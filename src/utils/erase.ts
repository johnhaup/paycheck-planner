import { useStore } from "@/store";
import { useLocaleStore } from "@/stores/localeStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { useThemeStore } from "@/stores/themeStore";
import { t } from "@/localization/i18n";
import { withUndo } from "@/utils/undo";

/**
 * Settings › Erase all data: back to a fresh install. The budget is tombstoned (so sync erases it on
 * the other devices too) and the settings go back to their defaults; Pro stays, it belongs to the
 * store account. Undo in the toast puts both back.
 */
export function eraseAllData() {
  const theme = useThemeStore.getState();
  const notifications = useNotificationStore.getState();
  const { language, currency } = useLocaleStore.getState();
  withUndo(
    t("toasts.erased"),
    () => {
      useStore.setState({ incomeSources: [], expenses: [], assignments: [], paycheckOverrides: [] });
      useThemeStore.setState(useThemeStore.getInitialState());
      useNotificationStore.setState(useNotificationStore.getInitialState());
      useLocaleStore.getState().setCurrency(useLocaleStore.getInitialState().currency);
      // Through the setter: a language that changes direction reloads the app (RTL)
      useLocaleStore.getState().setLanguage(useLocaleStore.getInitialState().language);
    },
    () => {
      useThemeStore.setState(theme);
      useNotificationStore.setState(notifications);
      useLocaleStore.getState().setCurrency(currency);
      useLocaleStore.getState().setLanguage(language);
    }
  );
}
