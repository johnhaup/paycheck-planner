export function shortfallTransition(
  present: boolean,
  previous: boolean | null,
  reduceMotion: boolean,
  collapse: number
) {
  "worklet";
  if (previous === null || present === previous) return "idle";
  if (reduceMotion) return "instant";
  return collapse === 0 ? "spring" : "fade";
}
