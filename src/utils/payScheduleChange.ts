import { addDays, differenceInCalendarDays, max, subDays } from "date-fns";
import {
  formatPayDate,
  getPaycheck,
  getPaychecks,
  getPaychecksThrough,
  getTwoWeekPaycheckDate,
  isExpenseLinkedToPaycheck,
  parseLocalDate,
  type Paycheck,
} from "@/utils/payDates";
import { billKey, isLiveAssignment } from "@/utils/paycheckBills";
import type { Expense, ExpenseAssignment, IncomeSource, PaycheckOverride } from "@/types";

export interface ScheduleBudget {
  expenses: Expense[];
  assignments: ExpenseAssignment[];
  paycheckOverrides: PaycheckOverride[];
}

/** How far from its old pay date a recurring bill's mark or a pay amount may move, in days */
const NEAR_DAYS = 15;

/** A recurring set-aside's "set aside" mark: money already saved, so it is never dropped */
export function isSavedMark(expense: Expense | undefined, a: ExpenseAssignment): boolean {
  return !!expense && expense.kind === "set-aside" && expense.isRecurring && !!a.paid && !a.skipped;
}

/**
 * After a source's pay schedule changes, moves each assignment and pay amount that sat on one of its
 * old paychecks and is on none of the new ones to a paycheck of the new schedule, keeping its id,
 * paid mark and amount. A one-time expense always moves (to the paycheck on or before its old date,
 * else the next one) and its due date follows. A recurring bill's row or a pay amount moves to the
 * nearest paycheck within NEAR_DAYS and otherwise stays where it was. Rows still on a paycheck are
 * never touched, so a save with no schedule change returns the arrays it was given. A recurring
 * set-aside's paid mark whose target paycheck already holds one stays on its old date, on no paycheck,
 * so the goal keeps counting it. A row for an every-2-weeks due date goes to the new schedule's
 * last paycheck on or before that date.
 */
export function moveToNewSchedule(
  oldSource: IncomeSource,
  newSource: IncomeSource,
  budget: ScheduleBudget
): ScheduleBudget {
  const isStranded = (sourceId: string, payDate: string) =>
    sourceId === oldSource.id && !!getPaycheck(oldSource, payDate) && !getPaycheck(newSource, payDate);

  const strandedAssignments = budget.assignments.filter((a) => isStranded(a.employerId, a.payDate));
  const strandedOverrides = budget.paycheckOverrides.filter((o) => isStranded(o.sourceId, o.payDate));
  if (strandedAssignments.length === 0 && strandedOverrides.length === 0) {
    return { expenses: budget.expenses, assignments: budget.assignments, paycheckOverrides: budget.paycheckOverrides };
  }

  // Monthly and semi-monthly schedules would otherwise invent paychecks before the first one
  const first = parseLocalDate(newSource.firstPayDate);
  const expenses = new Map(budget.expenses.map((e) => [e.id, e]));

  const nearest = (from: string, candidates: Paycheck[]) => {
    const date = parseLocalDate(from);
    const distance = (p: Paycheck) => Math.abs(differenceInCalendarDays(p.date, date));
    // Candidates are in date order, so on a tie the earlier one wins
    return candidates.reduce<Paycheck | undefined>((best, p) => (!best || distance(p) < distance(best) ? p : best), undefined);
  };
  const near = (payDate: string) => {
    const date = parseLocalDate(payDate);
    return getPaychecksThrough(newSource, max([subDays(date, NEAR_DAYS), first]), addDays(date, NEAR_DAYS));
  };

  const assignmentTarget = (a: ExpenseAssignment): string | undefined => {
    const expense = expenses.get(a.expenseId);
    if (!expense) return undefined;
    if (a.dueDate !== undefined) {
      const target = isLiveAssignment(expense, a) ? getTwoWeekPaycheckDate(newSource, a.dueDate) : undefined;
      return target && formatPayDate(target);
    }
    const date = parseLocalDate(a.payDate);
    if (!expense.isRecurring && !a.skipped) {
      const before = getPaychecksThrough(newSource, max([subDays(date, 31), first]), date).at(-1);
      const target = before ?? getPaychecks(newSource, max([date, first]), 1)[0];
      return target && formatPayDate(target.date);
    }
    let candidates = near(a.payDate);
    if (isExpenseLinkedToPaycheck(expense, oldSource.id, getPaycheck(oldSource, a.payDate), oldSource)) {
      // Only paychecks the bill still lands on, or it would show twice in a month
      candidates = candidates.filter((p) => isExpenseLinkedToPaycheck(expense, newSource.id, p, newSource));
    }
    const target = nearest(a.payDate, candidates);
    return target && formatPayDate(target.date);
  };

  // A paycheck holds one row per bill: the rows still in place come first
  const strandedIds = new Set(strandedAssignments.map((a) => a.id));
  const occupant = new Map<string, ExpenseAssignment>();
  const key = (a: ExpenseAssignment, payDate: string) => `${billKey(a.expenseId, a.dueDate)}|${payDate}`;
  for (const a of budget.assignments) {
    if (a.employerId === oldSource.id && !strandedIds.has(a.id)) occupant.set(key(a, a.payDate), a);
  }

  const moved = new Map<string, string>(); // assignment id → new pay date
  const dropped = new Set<string>(); // assignment ids
  const dueDates = new Map<string, string>(); // one-time expense id → new due date
  const byDate = <T extends { payDate: string }>(rows: T[]) =>
    [...rows].sort((a, b) => a.payDate.localeCompare(b.payDate));

  for (const a of byDate(strandedAssignments)) {
    const target = assignmentTarget(a);
    if (!target) continue;
    const taken = occupant.get(key(a, target));
    if (taken && !(taken.skipped && !a.skipped)) {
      if (!isSavedMark(expenses.get(a.expenseId), a)) dropped.add(a.id);
      continue;
    }
    // A bill that lands here replaces the marker that kept it off this paycheck
    if (taken) dropped.add(taken.id);
    occupant.set(key(a, target), { ...a, payDate: target });
    moved.set(a.id, target);
    const expense = expenses.get(a.expenseId);
    if (expense && !expense.isRecurring && !a.skipped) dueDates.set(expense.id, target);
  }

  const overrideDates = new Set(
    budget.paycheckOverrides.filter((o) => o.sourceId === oldSource.id && !strandedOverrides.includes(o)).map((o) => o.payDate)
  );
  const overrideMoves = new Map<PaycheckOverride, string | null>(); // null: dropped
  for (const o of byDate(strandedOverrides)) {
    const target = nearest(o.payDate, near(o.payDate));
    if (!target) continue;
    const payDate = formatPayDate(target.date);
    if (overrideDates.has(payDate)) {
      overrideMoves.set(o, null);
      continue;
    }
    overrideDates.add(payDate);
    overrideMoves.set(o, payDate);
  }

  return {
    expenses: dueDates.size
      ? budget.expenses.map((e) => (dueDates.has(e.id) ? { ...e, dueDate: dueDates.get(e.id) } : e))
      : budget.expenses,
    assignments: budget.assignments
      .filter((a) => !dropped.has(a.id))
      .map((a) => (moved.has(a.id) ? { ...a, payDate: moved.get(a.id)! } : a)),
    paycheckOverrides: budget.paycheckOverrides.flatMap((o) => {
      if (!overrideMoves.has(o)) return [o];
      const payDate = overrideMoves.get(o);
      return payDate ? [{ ...o, payDate }] : [];
    }),
  };
}
