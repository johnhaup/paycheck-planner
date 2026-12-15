import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode, useRef } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View, type LayoutChangeEvent, type ScrollViewInstance } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { toast } from "sonner-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, { FadeInDown, LayoutAnimationConfig } from "react-native-reanimated";
import { PaywallIcon, useBalancedText } from "@johnhaup/app-kit/paywall";
import { useGutters } from "@/hooks/useGutters";
import { useColumns } from "@/hooks/useColumns";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { MEASUREMENTS } from "@/constants/measurements";
import { DURATION, FADE_ENTERING, FADE_EXITING, LAYOUT_SPRING, SPRING } from "@/constants/motion";
import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { PRO_PRODUCT_ID, refreshProEntitlement, useIsPro, useProStoreConnection } from "@/services/pro";
import { hapticSuccess, hapticWarning } from "@/utils/haptics";
import type { TranslationKey } from "@/localization/i18n";
import { useScrollKeptOnResize } from "@/hooks/useScrollKeptOnResize";

type IconName = ComponentProps<typeof Ionicons>["name"];

const FEATURES: { icon: IconName; key: TranslationKey }[] = [
  { icon: "briefcase-outline", key: "pro.features.incomes" },
  { icon: "calendar-outline", key: "pro.features.projection" },
  { icon: "notifications-outline", key: "pro.features.reminders" },
  { icon: "wallet-outline", key: "pro.features.setAsides" },
  { icon: "create-outline", key: "pro.features.overrides" },
  { icon: "time-outline", key: "pro.features.history" },
  { icon: "document-text-outline", key: "pro.features.csv" },
];

const SKUS = [PRO_PRODUCT_ID];

// The purchase footer is pinned like a toolbar, so its text stops growing here and the list keeps the room
const FOOTER_MAX_SCALE = 1.5;
// Past this the longest word of the title, tagline and rows is wider than a 375pt phone's 335pt row and
// iOS breaks it mid-word (React Native cannot hyphenate). Measured with CoreText in Manrope, falling back per
// glyph for scripts it lacks as iOS does (#219): the title's widest unbreakable unit is the unlocked title's ru
// "разблокирован" (153.4pt at 20pt bold), which fits up to 2.18x; the rows' is ml "ഓർമ്മപ്പെടുത്തലുകൾ"
// (133.5pt at 15pt), which fits a 289pt row up to 2.17x (HAU-158, HAU-182).
const LIST_MAX_SCALE = 2;
const FADE_HEIGHT = 32;
// The 1024 px store icon: PaywallIcon draws it at 96 pt, so it stays sharp at 3x
const APP_ICON = require("../assets/icon.png");
// The rows arrive one after the next once the sheet is most of the way up. Movement only (ReduceMotion.System):
// under Reduce Motion they are simply there and only the icon fades in.
const ROW_ENTERING = FEATURES.map((_, i) =>
  FadeInDown.springify()
    .duration(SPRING.snap.duration)
    .dampingRatio(SPRING.snap.dampingRatio)
    .delay(DURATION.move + i * DURATION.press)
);

/**
 * The one paywall: what Pro adds in a list that scrolls behind a pinned footer with the store's
 * localized price, Buy and Restore Purchases (the layout every paywall shares, see the brain's principles).
 */
// A modal reads its own safe area: iPhone Duo centres it clear of the status column when unfolded
export default function PaywallScreen() {
  return (
    <SafeAreaProvider>
      <LayoutAnimationConfig skipExiting>
        <Paywall />
      </LayoutAnimationConfig>
    </SafeAreaProvider>
  );
}

/**
 * One piece of the pinned footer: it fades in and out (under Reduce Motion too) and springs to its new
 * place when a piece above it comes or goes, so a state change never moves Buy in one frame.
 */
function FooterPart({ children }: { children: ReactNode }) {
  return (
    <Animated.View entering={FADE_ENTERING} exiting={FADE_EXITING} layout={LAYOUT_SPRING}>
      {children}
    </Animated.View>
  );
}

/**
 * Centred text that wraps into even lines. Give it a `key` that changes with the width it lays out in: the hook
 * measures again for a new window width only, and a modal's column settles after its first layout.
 */
function BalancedText({ children, style, ...rest }: ComponentProps<typeof AppText> & { children: string }) {
  const balanced = useBalancedText(children);
  return (
    <AppText {...rest} onTextLayout={balanced.onTextLayout} style={[style, balanced.style]}>
      {children}
    </AppText>
  );
}

function Paywall() {
  const router = useRouter();
  const colors = useColors();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const keptScroll = useScrollKeptOnResize(scrollRef);
  const insets = useSafeAreaInsets();
  const gutters = useGutters();
  const t = useT();
  const isPro = useIsPro();
  // "failed" covers an unreachable store and a store that answered without the product
  const [priceState, setPriceState] = useState<"loading" | "loaded" | "failed">("loading");
  const [busy, setBusy] = useState<"buy" | "restore" | undefined>();
  const [restoreMessage, setRestoreMessage] = useState<string | undefined>();
  const [footerHeight, setFooterHeight] = useState(0);
  // Both balanced texts are measured again when the sheet's layout changes, which always moves the footer's width
  const [footerWidth, setFooterWidth] = useState(0);

  // A connection that fails (no Play Store, billing unavailable) is only reported here
  const handleStoreError = useCallback(() => {
    setPriceState((state) => (state === "loading" ? "failed" : state));
  }, []);
  const { connected, products, fetchProducts, requestPurchase, restorePurchases, reconnect } =
    useProStoreConnection({ onError: handleStoreError });

  const product = useMemo(() => products.find((p) => p.id === PRO_PRODUCT_ID), [products]);

  const loadPrice = useCallback(() => {
    fetchProducts({ skus: SKUS, type: "in-app" }).then(
      () => setPriceState("loaded"),
      () => setPriceState("failed")
    );
  }, [fetchProducts]);

  // Try again reconnects first when the store was never reached; connecting loads the price
  const handleRetry = useCallback(() => {
    setPriceState("loading");
    if (connected) {
      loadPrice();
      return;
    }
    reconnect().then(
      (ok) => {
        if (!ok) setPriceState("failed");
      },
      () => setPriceState("failed")
    );
  }, [connected, loadPrice, reconnect]);

  // The root entitlement hook flips isPro when the store reports the purchase
  const handleBuy = useCallback(async () => {
    setBusy("buy");
    setRestoreMessage(undefined);
    try {
      await requestPurchase({
        request: { apple: { sku: PRO_PRODUCT_ID }, google: { skus: SKUS } },
        type: "in-app",
      });
    } catch {
      // Reported through the root hook's onPurchaseError
    } finally {
      setBusy(undefined);
    }
  }, [requestPurchase]);

  // The outcome stays in the footer: a toast would be gone before a slow reader reaches it
  const handleRestore = useCallback(async () => {
    setBusy("restore");
    setRestoreMessage(undefined);
    try {
      await restorePurchases();
      const restored = await refreshProEntitlement();
      if (restored) {
        hapticSuccess();
        toast.success(t("pro.restored"));
      } else {
        hapticWarning();
        setRestoreMessage(t("pro.nothingToRestore"));
      }
    } catch {
      hapticWarning();
      setRestoreMessage(t("pro.priceUnavailable"));
    } finally {
      setBusy(undefined);
    }
  }, [restorePurchases, t]);

  const handleDone = useCallback(() => {
    router.back();
  }, [router]);

  const handleFooterLayout = useCallback((event: LayoutChangeEvent) => {
    setFooterHeight(event.nativeEvent.layout.height);
    setFooterWidth(event.nativeEvent.layout.width);
  }, []);

  const containerStyle = useMemo(
    () => [styles.container, { backgroundColor: colors.modalBackground }],
    [colors]
  );
  // Regular width (a foldable unfolded, tablets): what Pro adds in the first column, the purchase
  // controls pinned at the bottom of the second, so neither runs across the fold
  const columns = useColumns();
  const contentStyle = useMemo(
    () => [
      styles.content,
      gutters,
      columns ? { paddingRight: columns.pastMiddle } : { paddingBottom: footerHeight },
    ],
    [gutters, footerHeight, columns]
  );
  const footerStyle = useMemo(
    () => (columns ? [styles.footer, { left: undefined, start: columns.pastMiddle }] : styles.footer),
    [columns]
  );
  const scrollIndicatorInsets = useMemo(() => ({ bottom: columns ? 0 : footerHeight }), [footerHeight, columns]);
  const fadeStyle = useMemo(
    () => [
      styles.fade,
      {
        experimental_backgroundImage: `linear-gradient(180deg, ${colors.modalBackgroundClear}, ${colors.modalBackground})`,
      },
    ],
    [colors]
  );
  const footerBodyStyle = useMemo(
    () => [
      gutters,
      columns ? { paddingLeft: 0 } : undefined,
      {
        backgroundColor: colors.modalBackground,
        // Android: clear of the navigation bar by as much as every other modal's last button
        paddingBottom: insets.bottom + (Platform.OS === "android" ? MEASUREMENTS.spacing.lg : MEASUREMENTS.spacing.md),
      },
    ],
    [colors, gutters, insets.bottom, columns]
  );

  useEffect(() => {
    if (connected && !product) {
      loadPrice();
    }
  }, [connected, product, loadPrice]);

  // The price loads inside the Buy button; only a failure adds a row above it
  const priceLoading = !product && priceState === "loading";

  return (
    <View style={containerStyle}>
      <ScrollView
        ref={scrollRef}
        {...keptScroll}
        contentContainerStyle={contentStyle}
        scrollIndicatorInsets={scrollIndicatorInsets}
        contentInsetAdjustmentBehavior="automatic"
      >
        <PaywallIcon source={APP_ICON} glow={colors.primary} />
        {/* Opening shows the heading at once; unlocking cross-fades it and the list springs if the tagline's height changes */}
        <LayoutAnimationConfig skipEntering>
          <Animated.View
            key={isPro ? "unlocked" : "locked"}
            entering={FADE_ENTERING}
            exiting={FADE_EXITING}
            style={styles.heading}
          >
            <AppText variant="title" center maxFontSizeMultiplier={LIST_MAX_SCALE}>
              {t(isPro ? "pro.unlockedTitle" : "pro.title")}
            </AppText>
            <BalancedText key={footerWidth} variant="meta" style={styles.tagline} maxFontSizeMultiplier={LIST_MAX_SCALE}>
              {t(isPro ? "pro.unlockedBody" : "pro.subtitle")}
            </BalancedText>
          </Animated.View>
        </LayoutAnimationConfig>

        <Animated.View style={styles.features} layout={LAYOUT_SPRING}>
          {FEATURES.map((feature, i) => (
            <Animated.View key={feature.key} entering={ROW_ENTERING[i]} style={styles.feature}>
              <Ionicons name={feature.icon} size={22} color={colors.primaryText} />
              <AppText variant="body" style={styles.featureText} maxFontSizeMultiplier={LIST_MAX_SCALE}>
                {t(feature.key)}
              </AppText>
            </Animated.View>
          ))}
        </Animated.View>
      </ScrollView>

      {/* Pinned over the list: the fade lets the rows scroll out behind the purchase controls */}
      {/* The footer springs with its height (it grows upward from the bottom) while its parts fade */}
      <Animated.View style={footerStyle} onLayout={handleFooterLayout} pointerEvents="box-none" layout={LAYOUT_SPRING}>
        <View style={fadeStyle} pointerEvents="none" />
        {/* The footer is there when the sheet opens; its parts fade only when the state changes */}
        <LayoutAnimationConfig skipEntering>
          <View style={footerBodyStyle}>
            {isPro ? (
              <FooterPart key="done">
                <AppButton title={t("common.done")} onPress={handleDone} maxFontSizeMultiplier={FOOTER_MAX_SCALE} />
              </FooterPart>
            ) : (
              <>
                {!product && priceState === "failed" ? (
                  <FooterPart key="priceFailed">
                    <View style={styles.priceState} accessibilityLiveRegion="polite">
                      <AppText variant="meta" center maxFontSizeMultiplier={FOOTER_MAX_SCALE}>
                        {t("pro.priceUnavailable")}
                      </AppText>
                      <AppButton
                        title={t("pro.retry")}
                        variant="outline"
                        onPress={handleRetry}
                        maxFontSizeMultiplier={FOOTER_MAX_SCALE}
                      />
                    </View>
                  </FooterPart>
                ) : null}
                <FooterPart key="buy">
                  <AppButton
                    title={product ? t("pro.buy", { price: product.displayPrice }) : t("pro.oneTime")}
                    onPress={handleBuy}
                    loading={priceLoading}
                    disabled={(!product && !priceLoading) || busy !== undefined}
                    maxFontSizeMultiplier={FOOTER_MAX_SCALE}
                  />
                  <BalancedText
                    key={footerWidth}
                    variant="caption"
                    style={styles.footnote}
                    maxFontSizeMultiplier={FOOTER_MAX_SCALE}
                  >
                    {t(Platform.OS === "android" ? "pro.footnoteAndroid" : "pro.footnote")}
                  </BalancedText>
                </FooterPart>
                {restoreMessage ? (
                  <FooterPart key="restoreMessage">
                    <AppText
                      variant="meta"
                      center
                      style={styles.restoreMessage}
                      accessibilityLiveRegion="polite"
                      maxFontSizeMultiplier={FOOTER_MAX_SCALE}
                    >
                      {restoreMessage}
                    </AppText>
                  </FooterPart>
                ) : null}
                {busy ? (
                  <FooterPart key="busy">
                    <ActivityIndicator style={styles.busy} color={colors.textSecondary} />
                  </FooterPart>
                ) : null}
                <FooterPart key="restore">
                  <AppButton
                    title={t("pro.restore")}
                    variant="outline"
                    onPress={handleRestore}
                    disabled={!connected || busy !== undefined}
                    style={styles.secondaryAction}
                    maxFontSizeMultiplier={FOOTER_MAX_SCALE}
                  />
                </FooterPart>
              </>
            )}
          </View>
        </LayoutAnimationConfig>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    // PaywallIcon's glow reaches 62 pt past the 96 pt icon (2.3x wide); it fades out before the opaque header
    paddingTop: MEASUREMENTS.spacing.section * 2,
  },
  heading: {
    marginTop: MEASUREMENTS.spacing.section,
  },
  tagline: {
    marginTop: MEASUREMENTS.spacing.md,
  },
  features: {
    gap: MEASUREMENTS.spacing.lg,
    marginVertical: MEASUREMENTS.spacing.section,
    paddingHorizontal: MEASUREMENTS.spacing.sm,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.lg,
  },
  featureText: {
    flex: 1,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  fade: {
    height: FADE_HEIGHT,
  },
  priceState: {
    alignItems: "center",
    gap: MEASUREMENTS.spacing.base,
    marginBottom: MEASUREMENTS.spacing.lg,
  },
  footnote: {
    marginTop: MEASUREMENTS.spacing.base,
  },
  restoreMessage: {
    marginTop: MEASUREMENTS.spacing.base,
  },
  busy: {
    marginTop: MEASUREMENTS.spacing.base,
  },
  secondaryAction: {
    marginTop: MEASUREMENTS.spacing.base,
  },
});
