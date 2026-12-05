/** Days a paycheck must be opened on before the rating sheet may show. */
export const OPEN_DAYS_TO_ASK = 3;
/** Bills set up before the budget counts as working for the user. */
export const BILLS_TO_ASK = 3;
/** No second ask sooner than this, even after an update. */
export const DAYS_BETWEEN_ASKS = 120;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReviewPromptState {
  /** Distinct local days (yyyy-MM-dd) a paycheck was opened on since the last ask, newest last */
  openDays: string[];
  askedVersion?: string;
  /** When the sheet was last asked for (ms) */
  askedAt?: number;
}

export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today added to the open days once; only the last few are kept. */
export function withOpenDay(openDays: string[], day: string): string[] {
  if (openDays.includes(day)) return openDays;
  return [...openDays, day].slice(-OPEN_DAYS_TO_ASK);
}

/**
 * The moment to ask: the budget is set up (income and at least three bills) and the user came back
 * to a paycheck on a third different day. At most once per app version and once per 120 days.
 */
export function shouldAskForReview(
  state: ReviewPromptState,
  budget: { incomeSources: number; bills: number },
  version: string,
  now: number
): boolean {
  if (budget.incomeSources < 1 || budget.bills < BILLS_TO_ASK) return false;
  if (state.openDays.length < OPEN_DAYS_TO_ASK) return false;
  if (state.askedVersion === version) return false;
  if (state.askedAt !== undefined && now - state.askedAt < DAYS_BETWEEN_ASKS * DAY_MS) return false;
  return true;
}
