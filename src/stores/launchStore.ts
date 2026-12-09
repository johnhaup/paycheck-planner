import { create } from "zustand";

/**
 * Whether the first screen has drawn its list: every row mounted and measured, at its opening
 * position. The launch cover fades only after that, or mounting the rows stalls the UI thread
 * through the fade and it shows as a cut (#363).
 */
export const useLaunchStore = create<{ firstScreenDrawn: boolean }>()(() => ({
  firstScreenDrawn: false,
}));

/** Module-level: a worklet can only hand `scheduleOnRN` a function defined outside a component */
export function markFirstScreenDrawn() {
  useLaunchStore.setState({ firstScreenDrawn: true });
}
