import type { Expense, ExpenseAssignment } from "@/types";

export interface RecentOneTimeExpense {
  /** The payee, trimmed and lower-cased: one entry per payee */
  key: string;
  /** The payee's most recent one-time expense, to copy payee, link, kind and icon from */
  expense: Expense;
  /** What it cost that time: the paycheck's own amount, else the expense's */
  amount: number;
}

function payeeKey(payee: string) {
  return payee.trim().toLowerCase();
}

/**
 * One-time expenses used before, one per payee, for adding again to the paycheck `sourceId` on
 * `payDate`. Payees used on this income source come first, then those only used on others, each
 * most recently used first. A payee already on this paycheck is left out.
 */
export function getRecentOneTimeExpenses(
  expenses: Expense[],
  assignments: ExpenseAssignment[],
  sourceId: string,
  payDate: string
): RecentOneTimeExpense[] {
  const byId = new Map(expenses.map((e) => [e.id, e]));
  const onThisPaycheck = new Set<string>();
  const latestAssignment = new Map<string, ExpenseAssignment>();
  for (const a of assignments) {
    if (a.skipped) continue;
    const expense = byId.get(a.expenseId);
    if (!expense) continue;
    if (a.payDate === payDate && a.employerId === sourceId) onThisPaycheck.add(payeeKey(expense.payee));
    const latest = latestAssignment.get(a.expenseId);
    if (!latest || a.payDate >= latest.payDate) latestAssignment.set(a.expenseId, a);
  }

  type Use = { date: string; order: number; expense: Expense; amount: number };
  const latest = new Map<string, Use>();
  const latestHere = new Map<string, Use>();
  // A later use wins; on the same date, the expense added later
  const isNewer = (use: Use, than: Use | undefined) =>
    !than || use.date > than.date || (use.date === than.date && use.order > than.order);

  expenses.forEach((expense, order) => {
    if (expense.isRecurring) return;
    const key = payeeKey(expense.payee);
    if (!key || onThisPaycheck.has(key)) return;
    const assignment = latestAssignment.get(expense.id);
    const date = assignment?.payDate ?? expense.dueDate;
    if (!date) return;
    const use: Use = { date, order, expense, amount: assignment?.amount ?? expense.amount };
    if (isNewer(use, latest.get(key))) latest.set(key, use);
    if (assignment?.employerId === sourceId && isNewer(use, latestHere.get(key))) latestHere.set(key, use);
  });

  const newestFirst = (a: [string, Use], b: [string, Use]) =>
    isNewer(a[1], b[1]) ? -1 : isNewer(b[1], a[1]) ? 1 : 0;
  const here = [...latestHere].sort(newestFirst);
  const elsewhere = [...latest].filter(([key]) => !latestHere.has(key)).sort(newestFirst);

  return [...here, ...elsewhere].map(([key, use]) => {
    // Shown and added with the amount of its most recent use, on any source
    const { expense, amount } = latest.get(key) ?? use;
    return { key, expense, amount };
  });
}

/** How many suggestions the one-time form offers under Payee */
export const SUGGESTION_LIMIT = 5;

/**
 * The first `limit` of `recents` whose payee contains `text` (trimmed, case-insensitive), in the
 * same order. Empty text matches every payee.
 */
export function filterRecentByPayee(
  recents: RecentOneTimeExpense[],
  text: string,
  limit = SUGGESTION_LIMIT
): RecentOneTimeExpense[] {
  const query = payeeKey(text);
  return recents.filter((r) => r.key.includes(query)).slice(0, limit);
}
