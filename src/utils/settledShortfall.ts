export function settledShortfall(remaining: number, shown: number, counting: boolean) {
  // During an accessibility fade the old balance stays visible until the midpoint.
  return !counting && shown === remaining && remaining < 0 ? -remaining : null;
}
