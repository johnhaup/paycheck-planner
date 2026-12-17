export interface TourSeen {
  paychecksSeen: boolean;
  settingsSeen: boolean;
}

/**
 * The tours' flags on the first launch that has none. Someone who already had an income source before this
 * version updates without a tour (they get it from Settings › Show tips again), and a launch that skips the
 * tours (`-skipTips`, the store demo build) marks both seen.
 */
export function initialTourSeen(hadIncome: boolean, skip: boolean): TourSeen {
  const seen = hadIncome || skip;
  return { paychecksSeen: seen, settingsSeen: seen };
}
