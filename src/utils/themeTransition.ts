import { requireOptionalNativeModule } from "expo";
import { DURATION } from "@/constants/motion";

/** iOS only (modules/theme-transition); elsewhere the theme still changes at once. */
const native = requireOptionalNativeModule<{
  freeze: () => Promise<boolean>;
  fade: (milliseconds: number) => Promise<void>;
}>("ThemeTransition");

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
