import { isRegularWidth } from "@/constants/layout";
import { MEASUREMENTS } from "@/constants/measurements";

export function keyboardSheetGap(androidKeyboardOpen: boolean, width: number, bottom: number) {
  if (!androidKeyboardOpen) return MEASUREMENTS.spacing.lg;
  // On unfold the keyboard can grow without a new keyboard event. Reserve
  // the taskbar clearance while Android refits the sheet to the wider window.
  return isRegularWidth(width) ? bottom + MEASUREMENTS.spacing.lg : 0;
}
