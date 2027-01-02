import { useCallback, useEffect, useMemo, useState } from "react";
import { Appearance, I18nManager, LogBox, Platform, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider, useRouter } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { CloudSyncProvider } from "@johnhaup/expo-cloud-sync";
import { PaymentPromptSheet } from "@/components/PaymentPromptSheet";
import { TourProvider } from "@johnhaup/app-kit/tour";
import { requireOptionalNativeModule } from "expo";
import { StatusBar } from "expo-status-bar";
import { NavigationBar } from "expo-navigation-bar";
import { Toaster } from "sonner-native";
import { ThemeContext, useColors, useEffectiveTheme, useIsDark } from "@/hooks/useColors";
import { useStackScreenOptions } from "@/hooks/useStackScreenOptions";
import { useT } from "@/hooks/useLocale";
import { usePaydayReminders } from "@/hooks/usePaydayReminders";
import { useTourStore } from "@/stores/tourStore";
import { TOUR_MOTION, useTourTheme } from "@/hooks/useTourConfig";
import { useProEntitlement } from "@/services/pro";
import { useWhatsNewStore } from "@/services/whatsNew";
import { useReviewPromptNavigation } from "@/services/reviewPrompt";
import { FONT_FAMILY } from "@/constants/font";
import { initDatabase } from "@/db/init";
import { SYNC_CONFIG } from "@/db/sync";
import { LaunchAnimation } from "@/components/LaunchAnimation";
import { AppAskProvider } from "@/components/AppAskProvider";
import { renderModalCloseButton } from "@/components/ModalCloseButton";
import { SyncedStores } from "@/components/SyncedStores";
import { ToastOverlay } from "@/components/ToastOverlay";
import { setAppNightMode } from "@/utils/themeTransition";

// sonner-native 0.27.0 passes dependency arrays to useDerivedValue/useAnimatedStyle,
// which Reanimated 4 warns about on native. The warning fires with the first toast
// and raises the LogBox banner over the tab bar in dev builds (HAU-60). LogBox is a
// no-op in release builds, so this only affects dev.
LogBox.ignoreLogs(["Dependencies should only be used on the web and are always ignored on native"]);

// UIKit takes its direction from the device language, React Native from the
// in-app one. modules/layout-direction makes the native headers follow React
// Native when the two disagree (HAU-171). iOS only.
void requireOptionalNativeModule<{ setRTL: (rtl: boolean) => Promise<void> }>("LayoutDirection")?.setRTL(
  I18nManager.isRTL
);

// Held until the database has loaded the stores, so the first screen shows the saved budget and theme.
// LaunchAnimation hides it and plays from the same picture.
SplashScreen.preventAutoHideAsync();

// A link that starts the app opens its screen over the tabs. Without this the linked screen is the
// stack's only one: Back leaves the app, and Android cannot present a form sheet with nothing
// under it, so it drew the sheet as a page from the top of the screen, under the status bar (#525).
export const unstable_settings = { anchor: "(tabs)" };

const TABS_OPTIONS = { headerShown: false };

const ANDROID_TOOLBAR_HEIGHT = 56;

/** Rendered once `initDatabase` has run */
function DatabaseReady({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [launched, setLaunched] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);
  const handleLaunched = useCallback(() => setLaunched(true), []);

  return (
    <>
      <SQLiteProvider databaseName="paycheck-planner.db" onInit={initDatabase}>
        <DatabaseReady onReady={handleReady} />
        <CloudSyncProvider config={SYNC_CONFIG}>
          <SyncedStores />
          <ThemedNavigator launched={launched} />
        </CloudSyncProvider>
      </SQLiteProvider>
      <LaunchAnimation ready={ready} onDone={handleLaunched} />
    </>
  );
}

function ThemedNavigator({ launched }: { launched: boolean }) {
  const themeMode = useEffectiveTheme();

  // Native chrome (tab bar, alerts, pickers) follows the OS-level scheme, so
  // mirror the in-app choice there (and in Android's per-app night mode).
  useEffect(() => {
    const scheme = themeMode === "system" ? "unspecified" : themeMode;
    Appearance.setColorScheme(scheme);
    setAppNightMode(scheme);
  }, [themeMode]);

  return (
    <ThemeContext value={themeMode}>
      <RootNavigator launched={launched} />
    </ThemeContext>
  );
}

function RootNavigator({ launched }: { launched: boolean }) {
  const colors = useColors();
  const isDark = useIsDark();
  const router = useRouter();
  const screenOptions = useStackScreenOptions();
  const t = useT();
  const whatsNewDue = useWhatsNewStore((s) => s.due);
  const tourTheme = useTourTheme();
  usePaydayReminders();
  useProEntitlement();
  useReviewPromptNavigation();

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.screenBackground,
        card: colors.cardBackground,
        text: colors.textDefault,
        border: colors.border,
      },
    };
  }, [isDark, colors]);

  const modalOptions = useMemo(
    () => ({
      presentation: "modal" as const,
      // Android pushes a modal as a full screen, so the stack would add its back arrow next to the X (HAU-786).
      ...(Platform.OS === "android" ? { headerBackVisible: false } : null),
      headerStyle: { backgroundColor: colors.modalBackground },
      contentStyle: { backgroundColor: colors.modalBackground },
    }),
    [colors]
  );

  const incomeFormOptions = useMemo(
    () => ({ ...modalOptions, title: t("screens.incomeSource"), headerRight: renderModalCloseButton }),
    [modalOptions, t]
  );

  const expenseFormOptions = useMemo(
    () => ({
      ...modalOptions,
      // See-through at rest so iOS paints its scroll-edge blur and hairline once the form scrolls under the bar (HAU-716).
      // iOS only: Android has no automatic content inset, so the form started under the bar and its Bill | Set-aside
      // control could not be tapped (HAU-669).
      ...(Platform.OS === "ios" ? { headerStyle: { backgroundColor: "transparent" }, headerTransparent: true } : null),
      title: t("screens.expense"),
      headerRight: renderModalCloseButton,
    }),
    [modalOptions, t]
  );

  const languageOptions = useMemo(
    () => ({ ...modalOptions, title: t("screens.language"), headerRight: renderModalCloseButton }),
    [modalOptions, t]
  );

  const currencyOptions = useMemo(
    () => ({ ...modalOptions, title: t("screens.currency"), headerRight: renderModalCloseButton }),
    [modalOptions, t]
  );

  const sheetOptions = useMemo(
    () => ({
      presentation: "formSheet" as const,
      headerShown: false,
      sheetAllowedDetents: "fitToContents" as const,
      sheetGrabberVisible: true,
      contentStyle: { backgroundColor: colors.modalBackground },
    }),
    [colors]
  );

  // The feature request sheet caps its content at the current top inset.
  // Let Android compute the keyboard lift against the full window when it resizes.
  const keyboardSheetOptions = useMemo(
    () => ({ ...sheetOptions, sheetShouldOverflowTopInset: true }),
    [sheetOptions]
  );

  const amountSheetOptions = useMemo(
    () => ({
      presentation: "transparentModal" as const,
      animation: "none" as const,
      headerShown: false,
      gestureEnabled: false,
      contentStyle: { backgroundColor: "transparent" },
    }),
    []
  );

  // Settings draws its own header (app/settings/_layout.tsx), so its tour can dim it
  const settingsOptions = useMemo(() => ({ ...modalOptions, headerShown: false }), [modalOptions]);

  const whatsNewOptions = useMemo(
    () => ({ ...modalOptions, title: t("whatsNew.title"), headerRight: renderModalCloseButton }),
    [modalOptions, t]
  );

  const paywallOptions = useMemo(
    () => ({ ...modalOptions, title: t("screens.pro"), headerRight: renderModalCloseButton }),
    [modalOptions, t]
  );

  const toastOptions = useMemo(
    () => ({
      style: { backgroundColor: colors.cardBackgroundElevated, borderColor: colors.border },
      titleStyle: { ...styles.toastText, color: colors.textDefault },
      descriptionStyle: { ...styles.toastText, color: colors.textSecondary },
      actionButtonStyle: { backgroundColor: colors.primary },
      actionButtonTextStyle: { ...styles.toastText, color: colors.onPrimary },
    }),
    [colors]
  );

  // iOS draws the toasts in an overlay window that leaves the VoiceOver cursor
  // alone (ToastOverlay). Android draws them in the app's own window, so they
  // start under the 56dp toolbar instead of covering its buttons for four
  // seconds. sonner-native's positioner is a zero-height box with the toasts
  // overflowing it, which Android accessibility reports as not visible,
  // children included (TalkBack and Maestro could not reach Undo): stretching
  // it to the bottom gives it a size, and it passes touches through.
  const { top: topInset } = useSafeAreaInsets();
  const toasterProps = useMemo(
    () =>
      Platform.OS === "android"
        ? { offset: topInset + ANDROID_TOOLBAR_HEIGHT + 8, positionerStyle: styles.androidToasts }
        : { ToasterOverlayWrapper: ToastOverlay },
    [topInset]
  );

  // The Paychecks tour waits for the launch animation too
  useEffect(() => {
    if (launched) useTourStore.setState({ launchDone: true });
  }, [launched]);

  // After the launch animation, so the sheet never comes up over the cover
  useEffect(() => {
    if (!launched || !whatsNewDue) return;
    useWhatsNewStore.setState({ due: false });
    router.push("/whats-new");
  }, [launched, whatsNewDue, router]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style={isDark ? "light" : "dark"} />
        {Platform.OS === "android" ? <NavigationBar style={isDark ? "light" : "dark"} /> : null}
        {/* Over the tabs' headers and tab bar; Settings is a native modal with its own providers. Questions above the tour */}
        <AppAskProvider>
        <TourProvider theme={tourTheme} motion={TOUR_MOTION}>
        <Stack screenOptions={screenOptions}>
          <Stack.Screen name="(tabs)" options={TABS_OPTIONS} />
          <Stack.Screen name="income-form" options={incomeFormOptions} />
          <Stack.Screen name="expense-form" options={expenseFormOptions} />
          <Stack.Screen name="settings" options={settingsOptions} />
          <Stack.Screen name="paywall" options={paywallOptions} />
          <Stack.Screen name="language" options={languageOptions} />
          <Stack.Screen name="currency" options={currencyOptions} />
          <Stack.Screen name="expense-amount" options={amountSheetOptions} />
          <Stack.Screen name="paycheck-amount" options={amountSheetOptions} />
          <Stack.Screen name="move-bill" options={sheetOptions} />
          <Stack.Screen name="date-picker" options={sheetOptions} />
          <Stack.Screen name="feature-request" options={keyboardSheetOptions} />
          <Stack.Screen name="whats-new" options={whatsNewOptions} />
        </Stack>
        <PaymentPromptSheet />
        </TourProvider>
        </AppAskProvider>
        <Toaster theme={isDark ? "dark" : "light"} toastOptions={toastOptions} {...toasterProps} />
      </ThemeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  androidToasts: {
    bottom: 0,
  },
  // sonner-native draws its own Text, so it needs AppText's font and alignment too
  toastText: {
    fontFamily: FONT_FAMILY,
    textAlign: "start",
  },
});
