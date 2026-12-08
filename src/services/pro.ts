import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { create } from "zustand";
import {
  finishTransaction,
  getAvailablePurchases,
  isUserCancelledError,
  restorePurchases,
  useIAP,
  type Purchase,
} from "expo-iap";
import { t } from "@/localization/i18n";
import { hapticSuccess } from "@/utils/haptics";
import {
  isProStoreMock,
  mockGetAvailablePurchases,
  useMockIAP,
  type ProStoreConnection,
} from "@/services/proStoreMock";
import { toastError } from "@/utils/toastError";

/** The one non-consumable: created in App Store Connect and Play Console under this id. */
export const PRO_PRODUCT_ID = "com.johnhaup.paycheckplanner.pro";

/**
 * Inlined at build time; only screenshot builds (expo-local-ship screenshots capture --build) set it.
 * `paycheck-planner://demo` then loads sample data with Pro on, so the store shots show Pro screens.
 */
export const IS_STORE_DEMO = process.env.EXPO_PUBLIC_STORE_DEMO === "1";

/**
 * The store connection for the root hook and the paywall: expo-iap, or the mock
 * store when the app was launched with `-proStoreMock` (QA only, see proStoreMock.ts).
 */
export const useProStoreConnection: ProStoreConnection = isProStoreMock ? useMockIAP : useIAP;

interface ProState {
  isPro: boolean;
  setIsPro: (isPro: boolean) => void;
}

/**
 * Cached entitlement. The store is asked again on every launch (see
 * useProEntitlement), so a refund revokes Pro on the next cold start while an
 * offline launch keeps whatever was last confirmed.
 */
export const useProStore = create<ProState>()(
  (set) => ({
    isPro: false,
    setIsPro: (isPro) => set({ isPro }),
  })
);

export function useIsPro(): boolean {
  return useProStore((s) => s.isPro);
}

export function hasProEntitlement(purchases: Purchase[]): boolean {
  return purchases.some((p) => p.productId === PRO_PRODUCT_ID && p.purchaseState === "purchased");
}

/**
 * Pro purchases Google Play still holds unacknowledged. Play refunds and revokes those after
 * 3 days, and one that first shows up in a read (a promo code redeemed in the Play Store, or a
 * purchase whose listener never ran because the app was killed) never reaches the purchase
 * listener, which is the only other place that acknowledges. iOS purchases carry no flag.
 */
export function unacknowledgedProPurchases(purchases: Purchase[]): Purchase[] {
  return purchases.filter(
    (p) =>
      p.productId === PRO_PRODUCT_ID &&
      p.purchaseState === "purchased" &&
      "isAcknowledgedAndroid" in p &&
      p.isAcknowledgedAndroid === false
  );
}

/** Tokens being acknowledged right now, so a launch read and a foreground read do not both send one. */
const acknowledging = new Set<string>();

async function acknowledgeOnPlay(purchases: Purchase[]) {
  if (Platform.OS !== "android" || isProStoreMock) return;
  for (const purchase of unacknowledgedProPurchases(purchases)) {
    const key = purchase.purchaseToken ?? purchase.id;
    if (acknowledging.has(key)) continue;
    acknowledging.add(key);
    try {
      await finishTransaction({ purchase, isConsumable: false });
    } catch {
      // Still unacknowledged: the next launch or foreground read tries again within Play's 3 days
    } finally {
      acknowledging.delete(key);
    }
  }
}

/**
 * Reads the store's current entitlements and updates the cache, and on Android acknowledges a
 * Pro purchase Play has not seen acknowledged. Throws when the store is unreachable.
 */
export async function refreshProEntitlement(): Promise<boolean> {
  const purchases = isProStoreMock
    ? await mockGetAvailablePurchases(PRO_PRODUCT_ID)
    : await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
  const isPro = hasProEntitlement(purchases);
  useProStore.getState().setIsPro(isPro);
  await acknowledgeOnPlay(purchases);
  return isPro;
}

/** Settings › Restore purchases: asks the store to restore (App Store sync on iOS), then re-reads the entitlement. */
export async function restoreProPurchases(): Promise<boolean> {
  if (!isProStoreMock) await restorePurchases();
  return refreshProEntitlement();
}

async function handlePurchase(purchase: Purchase) {
  if (purchase.productId !== PRO_PRODUCT_ID || purchase.purchaseState !== "purchased") return;
  useProStore.getState().setIsPro(true);
  hapticSuccess();
  if (!isProStoreMock) {
    await finishTransaction({ purchase, isConsumable: false });
  }
}

function ignore() {}

/**
 * Mounted once at the root: connects to the store, grants Pro for any
 * completed purchase of the product (including ones finished while the paywall
 * was closed, such as an approved Ask to Buy) and re-checks the entitlement on
 * every launch. On Android it also re-checks whenever the app comes back to the
 * foreground, as Google asks for purchases made outside the app (a promo code
 * redeemed in the Play Store), so those are acknowledged in time.
 */
export function useProEntitlement() {
  const { connected } = useProStoreConnection({
    onPurchaseSuccess: (purchase) => {
      handlePurchase(purchase).catch(ignore);
    },
    onPurchaseError: (error) => {
      if (!isUserCancelledError(error)) {
        toastError(t("pro.purchaseFailed"));
      }
    },
  });

  useEffect(() => {
    // A screenshot build has no purchase; asking the store would take the demo's Pro away again
    if (connected && !IS_STORE_DEMO) {
      refreshProEntitlement().catch(ignore);
    }
  }, [connected]);

  useEffect(() => {
    if (!connected || IS_STORE_DEMO || Platform.OS !== "android") return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshProEntitlement().catch(ignore);
    });
    return () => subscription.remove();
  }, [connected]);
}
