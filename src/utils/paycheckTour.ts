export function paycheckTourPosition(
  offset: number | null,
  top: number | null,
  gliding: boolean,
  slack: number,
) {
  "worklet";
  if (offset === null || top === null) return null;
  if (gliding) return "moving";
  return Math.abs(offset - top) <= slack ? "ready" : "away";
}
