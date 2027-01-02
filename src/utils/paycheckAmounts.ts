import type { Expense, ExpenseFlex, IncomeSource, PaycheckOverride } from "@/types";

/** This paycheck's pay amount: its override if one was set, else the source's usual amount. */
export function getPayAmount(source: IncomeSource, payDate: string, overrides: PaycheckOverride[]): number {
  return overrides.find((o) => o.sourceId === source.id && o.payDate === payDate)?.payAmount ?? source.payAmount;
}

export function assignmentOverride(expense: Expense | undefined, amount: number) {
  return !getFlex(expense) && amount === expense?.amount ? undefined : amount;
}

/** How this expense adjusts itself on a paycheck; undefined for a bill, a fixed set-aside or a value this version does not know. */
export function getFlex(expense: Expense | undefined): ExpenseFlex | undefined {
  if (expense?.kind !== "set-aside") return undefined;
  return expense.flex === "shrink" || expense.flex === "absorb" || expense.flex === "remainder" ? expense.flex : undefined;
}

/** The usual amount: what the Expenses tab counts. "Takes what's left" has none, so it counts as 0. */
export function plannedAmount(expense: Expense): number {
  return getFlex(expense) === "remainder" ? 0 : expense.amount;
}

/** One row of a paycheck, as far as its amount goes. */
export interface AmountRow {
  /** Undefined for a row whose expense no longer exists; it counts as 0 */
  expense?: Expense;
  /** The row's own amount for this paycheck: typed by hand, or stored when it was marked set aside */
  amount?: number;
  amountStored?: boolean;
  /** Every-2-weeks bills: the due date the row is for */
  dueDate?: string;
}

export interface PaycheckAmount {
  amount: number;
  /** An adjusting set-aside whose amount moved away from its planned one: the planned amount */
  planned?: number;
}

/**
 * Sums of amounts drift by a fraction of a cent (1746.4 + 403.6 is a hair over 2150), which would
 * show a paycheck that an adjusting set-aside brought to exactly 0 as short.
 */
export function roundCents(amount: number) {
  return Math.round(amount * 100) / 100;
}

/**
 * The amount every row of one paycheck shows, in the order of `rows`. Every row shows its own amount
 * for this paycheck if it has one, else its usual amount, except one: the first set-aside in
 * bill-list order (`expenses`) that adjusts itself (`Expense.flex`) and has no amount of its own here.
 * Its amount follows the paycheck's pay and its other rows:
 *
 * - shrink: the planned amount, less whatever the paycheck is short by
 * - absorb: the planned amount, less what the other rows cost over their usual amounts and what the
 *   pay is under the source's usual pay (so it grows when they cost less or the pay is higher)
 * - remainder: whatever the paycheck has left
 *
 * never below 0. Any other adjusting set-aside on the paycheck keeps its planned amount.
 */
export function getPaycheckAmounts(
  rows: AmountRow[],
  expenses: Expense[],
  payAmount: number,
  usualPay: number
): PaycheckAmount[] {
  const base = rows.map((row) => row.amount ?? (row.expense ? plannedAmount(row.expense) : 0));
  const result: PaycheckAmount[] = base.map((amount) => ({ amount }));

  // Picked by its place in the bill list, never by row position: callers order their rows differently
  let adjusting = -1;
  let adjustingOrder = Infinity;
  rows.forEach((row, index) => {
    const expense = row.expense;
    if (!expense || !getFlex(expense)) return;
    const order = expenses.findIndex((e) => e.id === expense.id);
    const earlier =
      order < adjustingOrder ||
      (order === adjustingOrder && (row.dueDate ?? "") < (rows[adjusting].dueDate ?? ""));
    if (earlier) {
      adjusting = index;
      adjustingOrder = order;
    }
  });
  const row = rows[adjusting];
  const flex = getFlex(row?.expense);
  if (!row?.expense || !flex) return result;

  const planned = plannedAmount(row.expense);
  const moved = (amount: number): PaycheckAmount =>
    flex !== "remainder" && amount !== planned ? { amount, planned } : { amount };

  if (row.amount !== undefined) {
    // Typed by hand or stored when it was marked set aside: it no longer follows the paycheck
    if (row.amountStored) result[adjusting] = moved(row.amount);
    return result;
  }

  const others = base.reduce((sum, amount, index) => (index === adjusting ? sum : sum + amount), 0);
  let amount: number;
  if (flex === "absorb") {
    // A one-time expense has no usual amount to differ from
    const over = rows.reduce(
      (sum, other, index) =>
        index !== adjusting && other.expense?.isRecurring ? sum + base[index] - plannedAmount(other.expense) : sum,
      0
    );
    amount = planned - over + (payAmount - usualPay);
  } else {
    const left = payAmount - others;
    amount = flex === "shrink" ? Math.min(planned, left) : left;
  }
  result[adjusting] = moved(Math.max(0, roundCents(amount)));
  return result;
}
