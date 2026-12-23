import { beforeEach, expect, mock, test } from "bun:test";
import type { Purchase } from "expo-iap";

// A stand-in store: what getAvailablePurchases returns, and every finishTransaction it receives
let storePurchases: Purchase[] = [];
const finishTransaction = mock(async (_args: { purchase: Purchase; isConsumable: boolean }) => {});
const platform = { OS: "android" as "android" | "ios" };

mock.module("react-native", () => ({
  Platform: platform,
  AppState: { addEventListener: () => ({ remove() {} }) },
  Keyboard: { dismiss: () => {} },
  AccessibilityInfo: { sendAccessibilityEvent: () => {} },
}));
mock.module("expo-iap", () => ({
  finishTransaction,
  getAvailablePurchases: async () => storePurchases,
  isUserCancelledError: () => false,
  restorePurchases: async () => {},
  useIAP: () => ({ connected: false }),
}));
mock.module("@/services/proStoreMock", () => ({
  isProStoreMock: false,
  mockGetAvailablePurchases: async () => [],
  useMockIAP: () => ({ connected: false }),
}));
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/utils/haptics", () => ({ hapticSuccess: () => {} }));
mock.module("@/utils/toastError", () => ({ toastError: () => {} }));

const { PRO_PRODUCT_ID, refreshProEntitlement, useProStore } = await import("@/services/pro");

function playPurchase(isAcknowledgedAndroid: boolean, productId = PRO_PRODUCT_ID): Purchase {
  return {
    id: `order-${productId}`,
    storeId: `order-${productId}`,
    productId,
    platform: "android",
    store: "google",
    purchaseState: "purchased",
    purchaseToken: `token-${productId}-${isAcknowledgedAndroid}`,
    isAcknowledgedAndroid,
    isAutoRenewing: false,
    quantity: 1,
    transactionDate: 0,
  } as Purchase;
}

function appStorePurchase(): Purchase {
  return {
    id: "tx",
    storeId: "tx",
    transactionId: "tx",
    productId: PRO_PRODUCT_ID,
    platform: "ios",
    store: "apple",
    purchaseState: "purchased",
    isAutoRenewing: false,
    quantity: 1,
    transactionDate: 0,
  } as Purchase;
}

beforeEach(() => {
  finishTransaction.mockClear();
  platform.OS = "android";
  useProStore.getState().setIsPro(false);
});

test("unacknowledged purchase at launch gets finished", async () => {
  const purchase = playPurchase(false);
  storePurchases = [purchase];
  expect(await refreshProEntitlement()).toBe(true);
  expect(useProStore.getState().isPro).toBe(true);
  expect(finishTransaction).toHaveBeenCalledTimes(1);
  expect(finishTransaction).toHaveBeenCalledWith({ purchase, isConsumable: false });
});

test("an acknowledged purchase or another product is not finished again", async () => {
  storePurchases = [playPurchase(true), playPurchase(false, "com.example.other")];
  expect(await refreshProEntitlement()).toBe(true);
  expect(finishTransaction).not.toHaveBeenCalled();
});

test("a failed acknowledgement keeps Pro and is retried on the next read", async () => {
  storePurchases = [playPurchase(false)];
  finishTransaction.mockImplementationOnce(async () => {
    throw new Error("offline");
  });
  expect(await refreshProEntitlement()).toBe(true);
  expect(await refreshProEntitlement()).toBe(true);
  expect(finishTransaction).toHaveBeenCalledTimes(2);
});

test("iOS: the launch read finishes nothing", async () => {
  platform.OS = "ios";
  storePurchases = [appStorePurchase()];
  expect(await refreshProEntitlement()).toBe(true);
  expect(finishTransaction).not.toHaveBeenCalled();
});

test("a refunded purchase takes Pro away and finishes nothing", async () => {
  useProStore.getState().setIsPro(true);
  storePurchases = [];
  expect(await refreshProEntitlement()).toBe(false);
  expect(useProStore.getState().isPro).toBe(false);
  expect(finishTransaction).not.toHaveBeenCalled();
});
