import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import { DURATION } from "@/constants/motion";

/** modules/theme-transition: the cross-fade on iOS; `setAppNightMode` exists on Android only. */
const native = requireOptionalNativeModule<{
  freeze: () => Promise<boolean>;
  fade: (milliseconds: number) => Promise<void>;
  setAppNightMode?: (mode: "light" | "dark" | "unspecified") => void;
}>("ThemeTransition");

/**
 * Android 12+: the system's per-app night mode, set next to `Appearance.setColorScheme`, so native
 * alerts, pickers and the launch splash keep Settings → Appearance after a cold start
 * (paycheck-planner#415). "unspecified" follows the phone.
 */
export function setAppNightMode(mode: "light" | "dark" | "unspecified") {
  if (Platform.OS === "android") native?.setAppNightMode?.(mode);
}

/**
 * Applies a theme change under a snapshot of the window that then fades out, so background, cards
 * and text cross-fade together instead of swapping palettes in one frame (paycheck-planner#389).
 * The fade starts two frames after the change, once the re-themed views are on screen.
 */
export async function crossFadeTheme(apply: () => void) {
  const frozen = native ? await native.freeze().catch(() => false) : false;
  apply();
  if (!frozen) return;
  requestAnimationFrame(() => requestAnimationFrame(() => void native?.fade(DURATION.fade)));
}
