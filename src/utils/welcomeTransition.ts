export function welcomeTransition(leaving: boolean, overlayTop: number | null) {
  "worklet";
  if (!leaving) return "idle";
  return overlayTop === null ? "measure" : "fade";
}
