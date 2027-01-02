import { create } from "zustand";
import { randomUUID } from "expo-crypto";
import { getPaycheck, isEveryTwoWeeks, isExpenseLinkedToPaycheck } from "@/utils/payDates";
import { getScheduleChangeSkips } from "@/utils/billScheduleChange";
import { isSavedMark, moveToNewSchedule } from "@/utils/payScheduleChange";
import { billKey, getPaycheckBills, paycheckHasBill, type BillRef } from "@/utils/paycheckBills";
import { assignmentOverride, getFlex, plannedAmount, type PaycheckAmount } from "@/utils/paycheckAmounts";
import type {
  IncomeSource,
  Expense,
  ExpenseAssignment,
  PaycheckOverride,
  PaycheckRef,
} from "@/types";

interface AppState {
  incomeSources: IncomeSource[];
  expenses: Expense[];
  assignments: ExpenseAssignment[];
  paycheckOverrides: PaycheckOverride[];

  addIncomeSource: (source: Omit<IncomeSource, "id">) => void;
  updateIncomeSource: (id: string, updates: Partial<Omit<IncomeSource, "id">>) => void;
  deleteIncomeSource: (id: string) => void;

  addExpense: (expense: Omit<Expense, "id">) => string;
  updateExpense: (id: string, updates: Partial<Omit<Expense, "id">>) => void;
  deleteExpense: (id: string) => void;

  /** `dueDate`: the occurrence of an every-2-weeks bill the row is for */
  assignExpense: (expenseId: string, payDate: string, incomeSourceId: string, dueDate?: string) => string;
  unassignExpense: (assignmentId: string) => void;
  togglePaid: (assignmentId: string) => void;
  /** Marks these bills paid on one paycheck, assigning any linked bill that isn't yet */
  markPaid: (bills: (BillRef & { editedAmount?: number })[], payDate: string, incomeSourceId: string) => void;
  setAssignmentAmount: (assignmentId: string, amount: number | undefined) => void;
  /** Moves a one-time expense to a single paycheck, keeping its paid state */
  rescheduleExpense: (expenseId: string, payDate: string, incomeSourceId: string) => void;
  /** Moves one paycheck's bill to another paycheck, keeping its amount and paid state */
  moveExpense: (expenseId: string, from: PaycheckRef, to: PaycheckRef, dueDate?: string) => void;
  /** Overrides one paycheck's pay amount; undefined restores the source's usual amount */
  setPaycheckAmount: (sourceId: string, payDate: string, payAmount: number | undefined) => void;
}

/**
 * The row marked paid. An adjusting set-aside (`Expense.flex`) with no amount of its own keeps the
 * amount it shows at that moment (`amounts`: its paycheck's), so later changes to the paycheck do
 * not rewrite money already saved.
 */
function markedPaid<T extends Omit<ExpenseAssignment, "id">>(
  row: T,
  expenses: Expense[],
  amounts: () => Map<string, PaycheckAmount>
): T {
  const paid = { ...row, paid: true };
  if (row.paid || row.amount !== undefined || !getFlex(expenses.find((e) => e.id === row.expenseId))) return paid;
  const shown = amounts().get(billKey(row.expenseId, row.dueDate));
  return shown ? { ...paid, amount: shown.amount, amountStored: true } : paid;
}

export const useStore = create<AppState>()(
  (set, get) => ({
    incomeSources: [],
    expenses: [],
    assignments: [],
    paycheckOverrides: [],

    addIncomeSource: (source) =>
      set((s) => ({
        incomeSources: [...s.incomeSources, { ...source, id: randomUUID() }],
      })),

    updateIncomeSource: (id, updates) =>
      set((s) => {
        const old = s.incomeSources.find((e) => e.id === id);
        if (!old) return s;
        const next = { ...old, ...updates };
        return {
          incomeSources: s.incomeSources.map((e) => (e.id === id ? next : e)),
          // Bills, paid marks and pay amounts on paychecks the new schedule drops move with it
          ...moveToNewSchedule(old, next, s),
        };
      }),

    deleteIncomeSource: (id) =>
      set((s) => {
        const expensesById = new Map(s.expenses.map((e) => [e.id, e]));
        return {
          incomeSources: s.incomeSources.filter((e) => e.id !== id),
          // A set-aside's paid marks are money already saved: they outlive the source so the goal keeps its progress
          assignments: s.assignments.filter((a) => a.employerId !== id || isSavedMark(expensesById.get(a.expenseId), a)),
          paycheckOverrides: s.paycheckOverrides.filter((o) => o.sourceId !== id),
          expenses: s.expenses.map((e) =>
            e.incomeSourceId === id
              ? { ...e, incomeSourceId: undefined, linkSchedule: undefined, paycheckOrdinal: undefined, repeatStart: undefined, dueDay: undefined }
              : e
          ),
        };
      }),

    addExpense: (expense) => {
      const id = randomUUID();
      set((s) => ({
        expenses: [...s.expenses, { ...expense, id }],
      }));
      return id;
    },

    updateExpense: (id, updates) =>
      set((s) => {
        const old = s.expenses.find((e) => e.id === id);
        if (!old) return s;
        const next = { ...old, ...updates };
        const skips = getScheduleChangeSkips(old, next, s.incomeSources, s.assignments);
        let assignments = s.assignments;
        if (old.isRecurring && (old.amount !== next.amount || getFlex(old) !== getFlex(next))) {
          s.assignments.forEach((row, index) => {
            if (row.expenseId !== id || !row.paid || row.skipped || row.amount !== undefined) return;
            if (assignments === s.assignments) assignments = [...s.assignments];
            assignments[index] = { ...row, amount: plannedAmount(old) };
          });
        }
        if (skips.length > 0) {
          assignments = assignments.concat(skips.map((ref) => ({
            id: randomUUID(),
            expenseId: id,
            payDate: ref.payDate,
            employerId: ref.sourceId,
            skipped: true,
          })));
        }
        return {
          expenses: s.expenses.map((e) => (e.id === id ? next : e)),
          assignments,
        };
      }),

    deleteExpense: (id) =>
      set((s) => ({
        expenses: s.expenses.filter((e) => e.id !== id),
        assignments: s.assignments.filter((a) => a.expenseId !== id),
      })),

    assignExpense: (expenseId, payDate, incomeSourceId, dueDate) => {
      // Re-adding a bill that was moved away revives its skip marker
      const skipped = get().assignments.find(
        (a) =>
          !dueDate &&
          a.skipped &&
          a.expenseId === expenseId &&
          a.payDate === payDate &&
          a.employerId === incomeSourceId
      );
      if (skipped) {
        set((s) => ({
          assignments: s.assignments.map((a) =>
            a.id === skipped.id ? { id: a.id, expenseId, payDate, employerId: incomeSourceId } : a
          ),
        }));
        return skipped.id;
      }
      const id = randomUUID();
      set((s) => ({
        assignments: [
          ...s.assignments,
          { id, expenseId, payDate, employerId: incomeSourceId, ...(dueDate ? { dueDate } : {}) },
        ],
      }));
      return id;
    },

    unassignExpense: (assignmentId) =>
      set((s) => ({
        assignments: s.assignments.filter((a) => a.id !== assignmentId),
      })),

    togglePaid: (assignmentId) =>
      set((s) => ({
        assignments: s.assignments.map((a) => {
          if (a.id !== assignmentId) return a;
          // An amount stored by marking goes back to following the paycheck; one typed by hand stays
          if (a.paid) return a.amountStored ? { ...a, paid: false, amount: undefined, amountStored: undefined } : { ...a, paid: false };
          return markedPaid(a, s.expenses, () => getPaycheckBills(s, a.payDate, a.employerId).amounts);
        }),
      })),

    markPaid: (bills, payDate, incomeSourceId) =>
      set((s) => {
        const keyOf = (b: BillRef) => billKey(b.expenseId, b.dueDate);
        const keys = new Map(bills.map((bill) => [keyOf(bill), bill.editedAmount]));
        function applyEdit<T extends BillRef>(row: T) {
          const amount = keys.get(keyOf(row));
          if (amount === undefined) return row;
          const expense = s.expenses.find((e) => e.id === row.expenseId);
          return { ...row, amount: assignmentOverride(expense, amount), amountStored: undefined };
        }
        const isTarget = (a: ExpenseAssignment) =>
          !a.skipped && keys.has(keyOf(a)) && a.payDate === payDate && a.employerId === incomeSourceId;
        // Read once, before any of them is marked
        let shown: Map<string, PaycheckAmount> | undefined;
        const amounts = () => (shown ??= getPaycheckBills(s, payDate, incomeSourceId).amounts);
        const assignments = s.assignments.map((a) => (isTarget(a) ? markedPaid(applyEdit(a), s.expenses, amounts) : a));
        const assigned = new Set(assignments.filter(isTarget).map(keyOf));
        for (const { expenseId, dueDate } of bills) {
          if (assigned.has(billKey(expenseId, dueDate))) continue;
          assigned.add(billKey(expenseId, dueDate));
          assignments.push({
            id: randomUUID(),
            ...markedPaid(
              applyEdit({ expenseId, payDate, employerId: incomeSourceId, ...(dueDate ? { dueDate } : {}) }),
              s.expenses,
              amounts
            ),
          });
        }
        return { assignments };
      }),

    setAssignmentAmount: (assignmentId, amount) =>
      set((s) => ({
        assignments: s.assignments.map((a) =>
          a.id === assignmentId ? { ...a, amount, amountStored: undefined } : a
        ),
      })),

    rescheduleExpense: (expenseId, payDate, incomeSourceId) =>
      set((s) => {
        const current = s.assignments.find((a) => a.expenseId === expenseId);
        return {
          expenses: s.expenses.map((e) =>
            e.id === expenseId ? { ...e, dueDate: payDate } : e
          ),
          assignments: [
            ...s.assignments.filter((a) => a.expenseId !== expenseId),
            {
              // A new row, so it sorts last after a relaunch too, as it does here
              id: randomUUID(),
              expenseId,
              payDate,
              employerId: incomeSourceId,
              paid: current?.paid,
              amount: current?.amount,
              amountStored: current?.amountStored,
            },
          ],
        };
      }),

    moveExpense: (expenseId, from, to, dueDate) =>
      set((s) => {
        // A paycheck holds one occurrence of a bill: moving onto one that has it would drop an amount from the plan
        if (paycheckHasBill(s, expenseId, to, dueDate)) return s;
        if (dueDate) {
          // An every-2-weeks occurrence lives where its row is, so the paycheck it left needs no marker
          const isOccurrence = (a: ExpenseAssignment) => a.expenseId === expenseId && a.dueDate === dueDate;
          const current = s.assignments.find(isOccurrence);
          return {
            assignments: [
              ...s.assignments.filter((a) => !isOccurrence(a)),
              {
                id: randomUUID(),
                expenseId,
                payDate: to.payDate,
                employerId: to.sourceId,
                paid: current?.paid,
                amount: current?.amount,
                amountStored: current?.amountStored,
                dueDate,
              },
            ],
          };
        }
        const expense = s.expenses.find((e) => e.id === expenseId);
        const source = s.incomeSources.find((src) => src.id === from.sourceId);
        const isAt = (a: ExpenseAssignment, ref: PaycheckRef) =>
          a.dueDate === undefined &&
          a.expenseId === expenseId &&
          a.payDate === ref.payDate &&
          a.employerId === ref.sourceId;
        const current = s.assignments.find((a) => isAt(a, from));
        // A linked bill would reappear on the paycheck it left, so leave a skip marker behind.
        // An every-2-weeks bill has no row without a due date unless it was added by hand.
        const leaveSkip =
          !!expense &&
          !!source &&
          !isEveryTwoWeeks(expense) &&
          isExpenseLinkedToPaycheck(expense, from.sourceId, getPaycheck(source, from.payDate), source);
        const assignments = s.assignments.filter((a) => !isAt(a, from) && !isAt(a, to));
        if (leaveSkip) {
          assignments.push({
            id: current?.id ?? randomUUID(),
            expenseId,
            payDate: from.payDate,
            employerId: from.sourceId,
            skipped: true,
          });
        }
        assignments.push({
          id: randomUUID(),
          expenseId,
          payDate: to.payDate,
          employerId: to.sourceId,
          paid: current?.paid,
          amount: current?.amount,
          amountStored: current?.amountStored,
        });
        return {
          assignments,
          expenses:
            expense && !expense.isRecurring
              ? s.expenses.map((e) => (e.id === expenseId ? { ...e, dueDate: to.payDate } : e))
              : s.expenses,
        };
      }),

    setPaycheckAmount: (sourceId, payDate, payAmount) =>
      set((s) => {
        const others = s.paycheckOverrides.filter(
          (o) => !(o.sourceId === sourceId && o.payDate === payDate)
        );
        return {
          paycheckOverrides:
            payAmount === undefined ? others : [...others, { sourceId, payDate, payAmount }],
        };
      }),
  })
);
