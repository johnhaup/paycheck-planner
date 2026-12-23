import { requireOptionalNativeModule } from "expo";

const native = requireOptionalNativeModule<{ focus: (label: string) => Promise<void> }>("BarButtonFocus");

/** iOS: VoiceOver's cursor to the native bar button with this label (modules/bar-button-focus, #481). No-op elsewhere. */
export function focusBarButton(label: string) {
  void native?.focus(label).catch(() => {});
}
