import { endOfMonth, max, startOfMonth } from "date-fns";
import {
  formatPayDate,
  getExpenseRepeatMonths,
  getPaycheck,
  getPaychecksThrough,
  isExpenseLinkedToPaycheck,
  parseLocalDate,
} from "@/utils/payDates";
import type { Expense, ExpenseAssignment, IncomeSource, PaycheckRef } from "@/types";

/**
 * After a by-month bill's schedule changes, the paychecks that need a skip marker. A month whose
 * occurrence already has a row (paid, a custom amount, or a marker because it was moved by hand)
 * keeps it; the paycheck the new schedule picks in that month gets a marker, so the month is not
 * budgeted twice. Months without a row follow the new schedule.
 */
export function getScheduleChangeSkips(
  old: Expense,
  next: Expense,
  incomeSources: IncomeSource[],
  assignments: ExpenseAssignment[]
): PaycheckRef[] {
  const oldSource = incomeSources.find((s) => s.id === old.incomeSourceId);
  const newSource = incomeSources.find((s) => s.id === next.incomeSourceId);
  if (!oldSource || !newSource || !old.isRecurring || !next.isRecurring) return [];
  if (getExpenseRepeatMonths(old) === undefined || getExpenseRepeatMonths(next) === undefined) return [];

  const rows = assignments.filter((a) => a.expenseId === old.id && a.dueDate === undefined);
  const hasRow = (ref: PaycheckRef) => rows.some((a) => a.payDate === ref.payDate && a.employerId === ref.sourceId);
  // Monthly and semi-monthly schedules would otherwise invent paychecks before the first one
  const first = parseLocalDate(newSource.firstPayDate);
  const skips: PaycheckRef[] = [];
  for (const row of rows) {
    if (row.employerId !== oldSource.id) continue;
    const paycheck = getPaycheck(oldSource, row.payDate);
    if (!paycheck || !isExpenseLinkedToPaycheck(old, oldSource.id, paycheck, oldSource)) continue;
    const targets = getPaychecksThrough(newSource, max([startOfMonth(paycheck.date), first]), endOfMonth(paycheck.date)).filter(
      (p) => isExpenseLinkedToPaycheck(next, newSource.id, p, newSource)
    );
    if (targets.length !== 1) continue;
    const ref = { payDate: formatPayDate(targets[0].date), sourceId: newSource.id };
    if (hasRow(ref) || skips.some((s) => s.payDate === ref.payDate && s.sourceId === ref.sourceId)) continue;
    skips.push(ref);
  }
  return skips;
}
