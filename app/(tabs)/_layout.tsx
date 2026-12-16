import { useEffect, useMemo, useState } from "react";
import { I18nManager, Keyboard, Platform } from "react-native";
import { NativeTabs } from "expo-router/native-tabs";
import { useSafeAreaFrame } from "react-native-safe-area-context";
import { isRegularWidth } from "@/constants/layout";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { FONT_FAMILY } from "@/constants/font";

const PAYCHECKS_SF = { default: "wallet.bifold", selected: "wallet.bifold.fill" } as const;
const INCOME_SF = { default: "briefcase", selected: "briefcase.fill" } as const;
const EXPENSES_SF = { default: "list.bullet.rectangle", selected: "list.bullet.rectangle.fill" } as const;
// The native tab bar follows iOS's direction, which ignores an in-app language that differs from the device's
const LABEL_STYLE = { fontFamily: FONT_FAMILY };
const NATIVE_PROPS = { direction: I18nManager.isRTL ? "rtl" : "ltr" } as const;

export default function TabsLayout() {
  const colors = useColors();
  const t = useT();
  const { width, height } = useSafeAreaFrame();
  // An iPhone Duo unfolded upright centres the floating tab bar on the fold, over both columns.
  // There the tabs move into iOS's sidebar, which overlays the first column only. Everywhere else
  // they stay a tab bar: folded and on its side iOS puts it in the control column, and a sidebar
  // on its side would dock and squeeze both columns.
  // iOS 27's keyboard is translucent and the native tab bar sits above any JS view, so a backdrop
  // cannot cover it (paycheck-planner-397): the bar hides while the keyboard is up.
  const [keyboardUp, setKeyboardUp] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    const show = Keyboard.addListener("keyboardWillShow", () => setKeyboardUp(true));
    const hide = Keyboard.addListener("keyboardWillHide", () => setKeyboardUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const tabPlacement = isRegularWidth(width) && height > width ? "sidebar" : "tabBar";

  // iOS 26 Liquid Glass derives its look from the content behind it, so only the
  // selected tint and the font are set there. Android's Material bar needs explicit colors.
  const tabBarProps = useMemo(
    () =>
      Platform.OS === "android"
        ? {
            tintColor: colors.tabBarActive,
            backgroundColor: colors.tabBarBackground,
            indicatorColor: colors.cardBackgroundElevated,
            rippleColor: colors.cardBackgroundElevated,
            iconColor: { default: colors.tabBarInactive, selected: colors.tabBarActive },
            labelStyle: {
              default: { fontFamily: FONT_FAMILY, color: colors.tabBarInactive },
              selected: { fontFamily: FONT_FAMILY, color: colors.tabBarActive },
            },
          }
        : { tintColor: colors.tabBarActive, labelStyle: LABEL_STYLE },
    [colors]
  );

  return (
    <NativeTabs {...tabBarProps} hidden={keyboardUp} preferredPlacement={tabPlacement} disableTransparentOnScrollEdge unstable_nativeProps={NATIVE_PROPS}>
      <NativeTabs.Trigger name="(paychecks)">
        <NativeTabs.Trigger.Label>{t("tabs.paychecks")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={PAYCHECKS_SF} md="account_balance_wallet" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="income">
        <NativeTabs.Trigger.Label>{t("tabs.income")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={INCOME_SF} md="work" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="expenses">
        <NativeTabs.Trigger.Label>{t("tabs.expenses")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={EXPENSES_SF} md="receipt_long" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
