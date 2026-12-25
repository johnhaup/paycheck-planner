import { expect, mock, test } from "bun:test";
import type { Expense, ExpenseAssignment, IncomeSource } from "@/types";

// The pay date helpers import the app's i18n and locale store, which load React Native; these tests need no strings
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const { getPaycheckBills, paycheckHasBill } = await import("@/utils/paycheckBills");

const PAY_DATE = "2026-11-27";
const source: IncomeSource = {
  id: "job",
  name: "Job",
  payAmount: 2000,
  payFrequency: "biweekly",
  firstPayDate: PAY_DATE,
};
const linked: Expense = { id: "rent", payee: "Rent", amount: 900, isRecurring: true, incomeSourceId: "job" };
const saving: Expense = { id: "save", kind: "set-aside", payee: "Savings", amount: 100, isRecurring: true, incomeSourceId: "job" };
const loose: Expense = { id: "gym", payee: "Gym", amount: 30, isRecurring: true };

function assignment(expenseId: string, extra: Partial<ExpenseAssignment> = {}): ExpenseAssignment {
  return { id: `a-${expenseId}`, expenseId, payDate: PAY_DATE, employerId: "job", ...extra };
}

function bills(assignments: ExpenseAssignment[]) {
  return getPaycheckBills({ incomeSources: [source], expenses: [saving, linked, loose], assignments }, PAY_DATE, "job");
}

test("linked and assigned bills are on the paycheck, bills before set-asides, and all start unpaid", () => {
  const result = bills([assignment("gym")]);
  expect(result.assignedExpenses.map((e) => e.id)).toEqual(["rent", "gym", "save"]);
  expect(result.unpaidExpenseIds).toEqual(["rent", "gym", "save"]);
});

test("paid bills drop out of the unpaid ones; with all paid there are none (no Mark all paid)", () => {
  expect(bills([assignment("rent", { paid: true })]).unpaidExpenseIds).toEqual(["save"]);
  const allPaid = bills([assignment("rent", { paid: true }), assignment("save", { paid: true })]);
  expect(allPaid.unpaidExpenseIds).toEqual([]);
});

test("a linked bill moved off the paycheck is not on it", () => {
  const result = bills([assignment("rent", { skipped: true })]);
  expect(result.assignedExpenses.map((e) => e.id)).toEqual(["save"]);
});

test("another source's paycheck or an unknown source has none of these bills", () => {
  const budget = { incomeSources: [source], expenses: [linked], assignments: [assignment("rent")] };
  expect(getPaycheckBills(budget, PAY_DATE, "other").assignedExpenses).toEqual([]);
  expect(getPaycheckBills(budget, "2026-12-11", "job").unpaidExpenseIds).toEqual(["rent"]);
});

// Bi-weekly from Fri 2026-12-26: Dec 26, Jan 9, Jan 23, Feb 6, Feb 20
const firstOn26th: IncomeSource = { ...source, firstPayDate: "2026-12-26" };
function dueDayBills(dueDay: number, payDate: string) {
  const bill: Expense = { ...linked, dueDay };
  return getPaycheckBills({ incomeSources: [firstOn26th], expenses: [bill], assignments: [] }, payDate, "job")
    .assignedExpenses.map((e) => e.id);
}

test("in the income's first month a bill due before the first paycheck is on no paycheck", () => {
  expect(dueDayBills(18, "2026-12-26")).toEqual([]);
});

test("from the next month the bill lands on the last paycheck on or before its due day", () => {
  expect(dueDayBills(18, "2027-01-09")).toEqual(["rent"]);
  expect(dueDayBills(18, "2027-01-23")).toEqual([]);
  expect(dueDayBills(18, "2027-02-06")).toEqual(["rent"]);
});

test("a due day on or after the first pay date still lands on the first paycheck", () => {
  expect(dueDayBills(26, "2026-12-26")).toEqual(["rent"]);
  expect(dueDayBills(31, "2026-12-26")).toEqual(["rent"]);
});

test("after the first month, a due day before every paycheck still falls back to the month's first one", () => {
  // Jan 9 and Jan 23; nothing on or before the 3rd
  expect(dueDayBills(3, "2027-01-09")).toEqual(["rent"]);
});

test("a paycheck has a bill that is linked or assigned to it, not one moved off it or never on it", () => {
  const budget = (assignments: ExpenseAssignment[]) => ({ incomeSources: [source], expenses: [linked, loose], assignments });
  const ref = { payDate: PAY_DATE, sourceId: "job" };
  expect(paycheckHasBill(budget([]), "rent", ref)).toBe(true);
  expect(paycheckHasBill(budget([assignment("gym")]), "gym", ref)).toBe(true);
  expect(paycheckHasBill(budget([assignment("rent", { skipped: true })]), "rent", ref)).toBe(false);
  expect(paycheckHasBill(budget([]), "gym", ref)).toBe(false);
});
