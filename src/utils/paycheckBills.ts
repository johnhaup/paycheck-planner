import {
  getPaycheck,
  getTwoWeekDueDates,
  isEveryTwoWeeks,
  isExpenseLinkedToPaycheck,
  isTwoWeekDueDate,
  type Paycheck,
} from "@/utils/payDates";
import { getPayAmount, getPaycheckAmounts, roundCents, type PaycheckAmount } from "@/utils/paycheckAmounts";
import type { Expense, ExpenseAssignment, IncomeSource, PaycheckOverride, PaycheckRef } from "@/types";

interface Budget {
  incomeSources: IncomeSource[];
  expenses: Expense[];
  assignments: ExpenseAssignment[];
  /** Left out where only the bills matter, not their amounts */
  paycheckOverrides?: PaycheckOverride[];
}

/** One occurrence of a bill: the bill, and for an every-2-weeks bill the due date it is for. */
export interface BillRef {
  expenseId: string;
  dueDate?: string;
}

export interface PaycheckBill {
  key: string;
  expense: Expense;
  dueDate?: string;
}

export function billsFirst(a: Expense, b: Expense) {
  return Number(a.kind === "set-aside") - Number(b.kind === "set-aside");
}

/** Identifies a bill's row on a paycheck: an every-2-weeks bill can be there once per due date. */
export function billKey(expenseId: string, dueDate?: string) {
  return dueDate ? `${expenseId}|${dueDate}` : expenseId;
}

/**
 * A row for a due date counts only while its bill is every 2 weeks and still due that day. The row
 * is kept otherwise, so changing the schedule back brings its paid mark and amount back.
 */
export function isLiveAssignment(expense: Expense | undefined, a: ExpenseAssignment) {
  return a.dueDate === undefined || (!!expense && isTwoWeekDueDate(expense, a.dueDate));
}

/**
 * The linked bills a paycheck carries with no row of their own. An every-2-weeks bill is there once
 * per due date that has no row anywhere (one with a row lives where its row is); any other bill once,
 * unless it has a row or a skip marker here.
 */
export function getLinkedBills(
  source: IncomeSource | undefined,
  paycheck: Paycheck | undefined,
  payDate: string,
  expenses: Expense[],
  assignments: ExpenseAssignment[]
): { expense: Expense; dueDate?: string }[] {
  if (!source) return [];
  const here = new Set<string>();
  const withDueDate = new Set<string>();
  for (const a of assignments) {
    if (a.dueDate !== undefined) withDueDate.add(billKey(a.expenseId, a.dueDate));
    else if (a.payDate === payDate && a.employerId === source.id) here.add(a.expenseId);
  }
  return expenses.flatMap((expense) => {
    if (isEveryTwoWeeks(expense)) {
      if (!paycheck) return [];
      return getTwoWeekDueDates(expense, source, paycheck)
        .filter((dueDate) => !withDueDate.has(billKey(expense.id, dueDate)))
        .map((dueDate) => ({ expense, dueDate }));
    }
    return !here.has(expense.id) && isExpenseLinkedToPaycheck(expense, source.id, paycheck, source) ? [{ expense }] : [];
  });
}

/**
 * The bills on one paycheck: those assigned to it and those linked to its source, bills before
 * set-asides, with the amount each shows there (`getPaycheckAmounts`), their total and the pay.
 */
export function getPaycheckBills(
  { incomeSources, expenses, assignments, paycheckOverrides = [] }: Budget,
  payDate: string,
  sourceId: string
) {
  const incomeSource = incomeSources.find((e) => e.id === sourceId);
  const paycheck = incomeSource ? getPaycheck(incomeSource, payDate) : undefined;
  const expensesById = new Map(expenses.map((e) => [e.id, e]));

  const assignedByKey = new Map<
    string,
    { assignmentId: string; paid: boolean; amount?: number; amountStored?: boolean }
  >();
  const found: PaycheckBill[] = [];
  for (const a of assignments) {
    const expense = expensesById.get(a.expenseId);
    // Skip markers (linked bills moved off this paycheck) add no row; those bills show under Available
    if (a.payDate !== payDate || a.employerId !== sourceId || a.skipped || !expense || !isLiveAssignment(expense, a)) {
      continue;
    }
    const key = billKey(a.expenseId, a.dueDate);
    assignedByKey.set(key, { assignmentId: a.id, paid: !!a.paid, amount: a.amount, amountStored: a.amountStored });
    found.push({ key, expense, dueDate: a.dueDate });
  }
  for (const { expense, dueDate } of getLinkedBills(incomeSource, paycheck, payDate, expenses, assignments)) {
    found.push({ key: billKey(expense.id, dueDate), expense, dueDate });
  }

  // In the order of the bill list, a bill's due dates oldest first
  const order = new Map(expenses.map((e, i) => [e.id, i]));
  const bills = found.sort(
    (a, b) =>
      billsFirst(a.expense, b.expense) ||
      (order.get(a.expense.id) ?? 0) - (order.get(b.expense.id) ?? 0) ||
      (a.dueDate ?? "").localeCompare(b.dueDate ?? "")
  );
  const unpaid: BillRef[] = bills
    .filter((b) => !assignedByKey.get(b.key)?.paid)
    .map((b) => ({ expenseId: b.expense.id, dueDate: b.dueDate }));

  const payAmount = incomeSource ? getPayAmount(incomeSource, payDate, paycheckOverrides) : 0;
  const amounts = new Map<string, PaycheckAmount>();
  let total = 0;
  getPaycheckAmounts(
    bills.map((b) => {
      const entry = assignedByKey.get(b.key);
      return { expense: b.expense, amount: entry?.amount, amountStored: entry?.amountStored, dueDate: b.dueDate };
    }),
    expenses,
    payAmount,
    incomeSource?.payAmount ?? 0
  ).forEach((amount, index) => {
    amounts.set(bills[index].key, amount);
    total += amount.amount;
  });

  total = roundCents(total);

  return { incomeSource, bills, assignedByKey, unpaid, payAmount, amounts, total, remaining: roundCents(payAmount - total) };
}

/** Whether the paycheck already carries this bill (for this due date), assigned or linked; one moved off it does not count. */
export function paycheckHasBill(budget: Budget, expenseId: string, ref: PaycheckRef, dueDate?: string) {
  const key = billKey(expenseId, dueDate);
  return getPaycheckBills(budget, ref.payDate, ref.sourceId).bills.some((b) => b.key === key);
}
