import { AccessibilityInfo, Keyboard, Platform } from "react-native";
import { ask as askSheet, type AskChoice, type AskOptions } from "@johnhaup/app-kit/ask";
import { t } from "@/localization/i18n";

/**
 * TalkBack only: App Kit sends its focus event in the commit that removes the sheet, before Android shows the
 * screen under it to TalkBack again, so TalkBack drops it and lands on the screen's title. One frame later it holds.
 */
function returnTalkBackFocus(returnFocus: AskOptions["returnFocus"]) {
  requestAnimationFrame(() => {
    // Null when the screen that asked closed with the answer
    const target = returnFocus?.current;
    if (target) AccessibilityInfo.sendAccessibilityEvent(target, "focus");
  });
}

/**
 * A question in the app's own sheet (`AppAskProvider` draws it), never `Alert.alert`. Resolves with the chosen
 * value; a tap outside or Back resolves with the `cancel` choice. The keyboard goes first, or it would cover the sheet.
 */
export async function ask<T>(
  title: string,
  message: string | undefined,
  choices: AskChoice<T>[],
  options?: AskOptions
) {
  Keyboard.dismiss();
  const answer = await askSheet(title, message, choices, options);
  if (Platform.OS === "android" && options?.returnFocus) returnTalkBackFocus(options.returnFocus);
  return answer;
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
