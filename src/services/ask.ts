import { Keyboard } from "react-native";
import { ask as askSheet, type AskChoice, type AskOptions } from "@johnhaup/app-kit/ask";
import { t } from "@/localization/i18n";

/**
 * A question in the app's own sheet (`AppAskProvider` draws it), never `Alert.alert`. Resolves with the chosen
 * value; a tap outside or Back resolves with the `cancel` choice. The keyboard goes first, or it would cover the sheet.
 */
export function ask<T>(title: string, message: string | undefined, choices: AskChoice<T>[], options?: AskOptions) {
  Keyboard.dismiss();
  return askSheet(title, message, choices, options);
}

/** A message with only OK, which a tap outside does not dismiss (as the alert could not be) */
export async function tell(title: string, message?: string, options?: AskOptions) {
  await ask(title, message, [{ label: t("common.ok"), value: undefined, role: "main" }], options);
}

/** A destructive confirmation: Cancel and the destructive choice. True when confirmed */
export function confirmDestructive(title: string, message: string, confirm: string, options?: AskOptions) {
  return ask(
    title,
    message,
    [
      { label: confirm, value: true, role: "destructive" },
      { label: t("common.cancel"), value: false, role: "cancel" },
    ],
    options
  );
}
