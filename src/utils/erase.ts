import type { RefObject } from "react";
import type { HostInstance } from "react-native";
import { useStore } from "@/store";
import { useLocaleStore } from "@/stores/localeStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { useThemeStore } from "@/stores/themeStore";
import { t } from "@/localization/i18n";
import { crossFadeTheme } from "@/utils/themeTransition";
import { withUndo } from "@/utils/undo";

/**
 * Settings › Erase all data: back to a fresh install. The budget is tombstoned (so sync erases it on
 * the other devices too) and the settings go back to their defaults; Pro stays, it belongs to the
 * store account. Undo in the toast puts both back. `returnFocus`: see `withUndo`.
 */
export function eraseAllData(returnFocus?: RefObject<HostInstance | null>) {
  const theme = useThemeStore.getState();
  const notifications = useNotificationStore.getState();
  const { language, currency } = useLocaleStore.getState();
  withUndo(
    t("toasts.erased"),
    () => {
      useStore.setState({ incomeSources: [], expenses: [], assignments: [], paycheckOverrides: [] });
      setThemeSettings(useThemeStore.getInitialState());
      useNotificationStore.setState(useNotificationStore.getInitialState());
      useLocaleStore.getState().setCurrency(useLocaleStore.getInitialState().currency);
      // Through the setter: a language that changes direction reloads the app (RTL)
      useLocaleStore.getState().setLanguage(useLocaleStore.getInitialState().language);
    },
    () => {
      setThemeSettings(theme);
      useNotificationStore.setState(notifications);
      useLocaleStore.getState().setCurrency(currency);
      useLocaleStore.getState().setLanguage(language);
    },
    returnFocus
  );
}

/** A Light app reset to the default Dark (or put back by Undo) cross-fades like the Appearance control. */
function setThemeSettings(next: ReturnType<typeof useThemeStore.getState>) {
  if (useThemeStore.getState().themeMode === next.themeMode) useThemeStore.setState(next);
  else void crossFadeTheme(() => useThemeStore.setState(next));
}
