import { expect, mock, test } from "bun:test";
import type { Expense, ExpenseAssignment, IncomeSource } from "@/types";

// The pay date helpers import the app's i18n and locale store, which load React Native; these tests need no strings
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const { getPaycheckBills, paycheckHasBill } = await import("@/utils/paycheckBills");
const { buildPaycheckItem } = await import("@/utils/paycheckMonths");
const { getPaycheck } = await import("@/utils/payDates");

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
  expect(result.bills.map((b) => b.expense.id)).toEqual(["rent", "gym", "save"]);
  expect(result.unpaid.map((b) => b.expenseId)).toEqual(["rent", "gym", "save"]);
});

test("paid bills drop out of the unpaid ones; with all paid there are none (no Mark all paid)", () => {
  expect(bills([assignment("rent", { paid: true })]).unpaid).toEqual([{ expenseId: "save" }]);
  const allPaid = bills([assignment("rent", { paid: true }), assignment("save", { paid: true })]);
  expect(allPaid.unpaid).toEqual([]);
});

test("a linked bill moved off the paycheck is not on it", () => {
  const result = bills([assignment("rent", { skipped: true })]);
  expect(result.bills.map((b) => b.expense.id)).toEqual(["save"]);
});

test("another source's paycheck or an unknown source has none of these bills", () => {
  const budget = { incomeSources: [source], expenses: [linked], assignments: [assignment("rent")] };
  expect(getPaycheckBills(budget, PAY_DATE, "other").bills).toEqual([]);
  expect(getPaycheckBills(budget, "2026-12-11", "job").unpaid).toEqual([{ expenseId: "rent" }]);
});

// Bi-weekly from Fri 2026-12-26: Dec 26, Jan 9, Jan 23, Feb 6, Feb 20
const firstOn26th: IncomeSource = { ...source, firstPayDate: "2026-12-26" };
function dueDayBills(dueDay: number, payDate: string) {
  const bill: Expense = { ...linked, dueDay };
  return getPaycheckBills({ incomeSources: [firstOn26th], expenses: [bill], assignments: [] }, payDate, "job")
    .bills.map((b) => b.expense.id);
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

// Semi-monthly on the 1st and 15th; a loan due every 2 weeks from Fri 2027-01-08: ..., Apr 2, Apr 16, Apr 30
const semi: IncomeSource = { id: "job", name: "Job", payAmount: 2000, payFrequency: "semi-monthly", firstPayDate: "2026-11-01", semiMonthlyDays: [1, 15] };
const loan: Expense = { id: "loan", payee: "Car loan", amount: 100, isRecurring: true, incomeSourceId: "job", linkSchedule: "every-2-weeks", repeatStart: "2027-01-08" };
const monthlyLoan: Expense = { ...loan, linkSchedule: "monthly", repeatStart: undefined };
const APR_15 = "2027-04-15";
function loanBills(assignments: ExpenseAssignment[], expense = loan, payDate = APR_15) {
  return getPaycheckBills({ incomeSources: [semi], expenses: [expense, { ...linked, id: "rent" }], assignments }, payDate, "job");
}
function loanRow(dueDate: string, extra: Partial<ExpenseAssignment> = {}): ExpenseAssignment {
  return { id: `a-${dueDate}`, expenseId: "loan", payDate: APR_15, employerId: "job", dueDate, ...extra };
}
function item(assignments: ExpenseAssignment[], expense = loan, payDate = APR_15) {
  const paycheck = getPaycheck(semi, payDate);
  if (!paycheck) throw new Error("no paycheck");
  return buildPaycheckItem(semi, paycheck, [expense], assignments, []);
}

test("a paycheck that covers two due dates has the every-2-weeks bill twice, one row per due date", () => {
  const result = loanBills([]);
  expect(result.bills.map((b) => b.key)).toEqual(["loan|2027-04-16", "loan|2027-04-30", "rent"]);
  expect(result.unpaid).toEqual([
    { expenseId: "loan", dueDate: "2027-04-16" },
    { expenseId: "loan", dueDate: "2027-04-30" },
    { expenseId: "rent", dueDate: undefined },
  ]);
  expect(item([]).expenses.map((e) => e.dueDate)).toEqual(["2027-04-16", "2027-04-30"]);
  expect(item([]).remaining).toBe(2000 - 200);
  // Apr 1 carries Apr 2 only
  expect(item([], loan, "2027-04-01").expenses.map((e) => e.dueDate)).toEqual(["2027-04-02"]);
});

test("a paid mark or an amount on one due date leaves the other as it was", () => {
  const rows = [loanRow("2027-04-16", { paid: true, amount: 80 })];
  const result = loanBills(rows);
  expect(result.assignedByKey.get("loan|2027-04-16")).toEqual({ assignmentId: "a-2027-04-16", paid: true, amount: 80 });
  expect(result.assignedByKey.has("loan|2027-04-30")).toBe(false);
  expect(result.unpaid.map((b) => b.dueDate)).toEqual(["2027-04-30", undefined]);
  expect(item(rows).expenses.map(({ dueDate, paid, amount }) => ({ dueDate, paid, amount }))).toEqual([
    { dueDate: "2027-04-16", paid: true, amount: 80 },
    { dueDate: "2027-04-30", paid: undefined, amount: 100 },
  ]);
  expect(paycheckHasBill({ incomeSources: [semi], expenses: [loan], assignments: rows }, "loan", { payDate: APR_15, sourceId: "job" }, "2027-04-30")).toBe(true);
  expect(paycheckHasBill({ incomeSources: [semi], expenses: [loan], assignments: rows }, "loan", { payDate: APR_15, sourceId: "job" })).toBe(false);
});

test("a due date moved to another paycheck lives there and leaves the one it was due on", () => {
  const rows = [loanRow("2027-04-30", { payDate: "2027-05-01" })];
  expect(loanBills(rows).bills.map((b) => b.key)).toEqual(["loan|2027-04-16", "rent"]);
  expect(loanBills(rows, loan, "2027-05-01").bills.map((b) => b.key)).toEqual(["loan|2027-04-30", "loan|2027-05-14", "rent"]);
});

test("rows for due dates disappear when the bill is monthly and return when it is every 2 weeks again", () => {
  const rows = [loanRow("2027-04-16", { paid: true }), loanRow("2027-04-30", { amount: 80 })];
  // Monthly on a semi-monthly source: the month's first paycheck
  expect(loanBills(rows, monthlyLoan).bills.map((b) => b.key)).toEqual(["rent"]);
  expect(item(rows, monthlyLoan).expenses).toEqual([]);
  expect(item(rows, monthlyLoan, "2027-04-01").expenses.map((e) => e.dueDate)).toEqual([undefined]);
  expect(item(rows).expenses.map(({ dueDate, paid, amount }) => ({ dueDate, paid, amount }))).toEqual([
    { dueDate: "2027-04-16", paid: true, amount: 100 },
    { dueDate: "2027-04-30", paid: undefined, amount: 80 },
  ]);
  // A next due date off the old 14-day grid hides the old rows too: Apr 17 only, with no row
  expect(item(rows, { ...loan, repeatStart: "2027-01-09" }).expenses.map((e) => [e.dueDate, e.assignmentId])).toEqual([
    ["2027-04-17", ""],
  ]);
});

test("rows without a due date on other schedules are untouched by the due date key", () => {
  const rows = [{ id: "a-loan", expenseId: "loan", payDate: "2027-04-01", employerId: "job", paid: true }];
  const result = loanBills(rows, monthlyLoan, "2027-04-01");
  expect(result.bills.map((b) => b.key)).toEqual(["loan", "rent"]);
  expect(result.assignedByKey.get("loan")).toEqual({ assignmentId: "a-loan", paid: true, amount: undefined });
  expect(result.unpaid).toEqual([{ expenseId: "rent", dueDate: undefined }]);
});

test("the amounts, their total and the pay are the paycheck's own: a typed amount, a pay override, a set-aside that gives way", () => {
  // 2000 pay: rent 900, gym 30, savings planned at 100
  const cushion: Expense = { ...saving, flex: "shrink" };
  const budget = (assignments: ExpenseAssignment[], payAmount?: number) =>
    getPaycheckBills(
      {
        incomeSources: [source],
        expenses: [cushion, linked, loose],
        assignments,
        paycheckOverrides: payAmount === undefined ? [] : [{ sourceId: "job", payDate: PAY_DATE, payAmount }],
      },
      PAY_DATE,
      "job"
    );
  const plain = budget([assignment("gym")]);
  expect({ payAmount: plain.payAmount, total: plain.total }).toEqual({ payAmount: 2000, total: 1030 });
  expect(plain.amounts.get("save")).toEqual({ amount: 100 });

  const short = budget([assignment("gym"), assignment("rent", { amount: 950 })], 1000);
  expect({ payAmount: short.payAmount, total: short.total }).toEqual({ payAmount: 1000, total: 1000 });
  expect(Object.fromEntries(short.amounts)).toEqual({
    rent: { amount: 950 },
    gym: { amount: 30 },
    save: { amount: 20, planned: 100 },
  });
  // The same paycheck built for the Paychecks list agrees
  const item = buildPaycheckItem(
    source,
    getPaycheck(source, PAY_DATE)!,
    [cushion, linked, loose],
    [assignment("gym"), assignment("rent", { amount: 950 })],
    [{ sourceId: "job", payDate: PAY_DATE, payAmount: 1000 }]
  );
  expect(item.expenses.map(({ expenseId, amount, plannedAmount }) => ({ expenseId, amount, plannedAmount }))).toEqual([
    { expenseId: "gym", amount: 30, plannedAmount: undefined },
    { expenseId: "rent", amount: 950, plannedAmount: undefined },
    { expenseId: "save", amount: 20, plannedAmount: 100 },
  ]);
  expect({ total: item.totalExpenses, remaining: item.remaining }).toEqual({ total: 1000, remaining: 0 });
  // Cents that do not add up exactly in binary still leave exactly nothing, not a shortfall
  const rest: Expense = { ...saving, flex: "remainder", amount: 0 };
  const odd: Expense = { ...linked, amount: 1746.4 };
  const exact = getPaycheckBills(
    { incomeSources: [source], expenses: [rest, odd], assignments: [], paycheckOverrides: [{ sourceId: "job", payDate: PAY_DATE, payAmount: 2150 }] },
    PAY_DATE,
    "job"
  );
  expect({ total: exact.total, remaining: exact.remaining }).toEqual({ total: 2150, remaining: 0 });
  expect(buildPaycheckItem(source, getPaycheck(source, PAY_DATE)!, [rest, odd], [], [{ sourceId: "job", payDate: PAY_DATE, payAmount: 2150 }]).remaining).toBe(0);
  // Without overrides handed in, the usual pay counts
  expect(getPaycheckBills({ incomeSources: [source], expenses: [cushion], assignments: [] }, PAY_DATE, "job").payAmount).toBe(2000);
});
