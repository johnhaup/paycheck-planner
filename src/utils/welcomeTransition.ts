export function welcomeTransition(leaving: boolean, overlayTop: number | null) {
  "worklet";
  if (!leaving) return "idle";
  return overlayTop === null ? "measure" : "fade";
}

// The list fills the overlay's parent, which starts below the toolbar on Android.
export function welcomeOverlayTop(welcomePageY: number, listPageY: number) {
  "worklet";
  return welcomePageY - listPageY;
}
