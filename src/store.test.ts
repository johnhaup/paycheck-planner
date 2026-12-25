import { beforeEach, expect, mock, test } from "bun:test";
import type { Expense, ExpenseAssignment, IncomeSource, PaycheckOverride } from "@/types";

// The pay date helpers import the app's i18n and locale store, which load React Native; these tests need no strings
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
mock.module("expo-crypto", () => ({ randomUUID: () => crypto.randomUUID() }));
const { useStore } = await import("@/store");
const { buildMonthGroups, buildPaycheckItem } = await import("@/utils/paycheckMonths");
const { getPaycheck } = await import("@/utils/payDates");
const { savedSoFar } = await import("@/utils/expenseSections");

// Weekly from Fri 2026-12-18: Dec 18, 25, Jan 1, ...
const diner: IncomeSource = { id: "diner", name: "Diner", payAmount: 800, payFrequency: "weekly", firstPayDate: "2026-12-18" };
const other: IncomeSource = { id: "other", name: "Other", payAmount: 500, payFrequency: "weekly", firstPayDate: "2026-12-18" };
const car: Expense = { id: "car", payee: "Car repair", amount: 420, isRecurring: false, dueDate: "2026-12-25" };
const rent: Expense = { id: "rent", payee: "Rent", amount: 100, isRecurring: true, incomeSourceId: "diner" };

const carRow: ExpenseAssignment = { id: "a-car", expenseId: "car", payDate: "2026-12-25", employerId: "diner", paid: true };
const rentRow: ExpenseAssignment = { id: "a-rent", expenseId: "rent", payDate: "2026-12-25", employerId: "diner", paid: true, amount: 50 };
const otherRow: ExpenseAssignment = { id: "a-other", expenseId: "car", payDate: "2026-12-25", employerId: "other" };
const override: PaycheckOverride = { sourceId: "diner", payDate: "2026-12-25", payAmount: 900 };
const otherOverride: PaycheckOverride = { sourceId: "other", payDate: "2026-12-25", payAmount: 600 };

function seed(extra: { assignments?: ExpenseAssignment[]; paycheckOverrides?: PaycheckOverride[] } = {}) {
  useStore.setState({
    incomeSources: [diner, other],
    expenses: [car, rent],
    assignments: [carRow, rentRow, otherRow, ...(extra.assignments ?? [])],
    paycheckOverrides: [override, otherOverride, ...(extra.paycheckOverrides ?? [])],
  });
}

const row = (id: string) => useStore.getState().assignments.find((a) => a.id === id);
const dinerOverrides = () => useStore.getState().paycheckOverrides.filter((o) => o.sourceId === "diner");
const carDueDate = () => useStore.getState().expenses.find((e) => e.id === "car")?.dueDate;

beforeEach(() => seed());

test("a first pay date a day earlier moves the one-time bill, paid marks, amounts and pay amount to the new paycheck", () => {
  useStore.getState().updateIncomeSource("diner", { firstPayDate: "2026-12-17" });
  expect(row("a-car")).toEqual({ ...carRow, payDate: "2026-12-24" });
  expect(carDueDate()).toBe("2026-12-24");
  expect(row("a-rent")).toEqual({ ...rentRow, payDate: "2026-12-24" });
  expect(dinerOverrides()).toEqual([{ ...override, payDate: "2026-12-24" }]);
  // Another source's rows on the same date stay
  expect(row("a-other")).toEqual(otherRow);
  expect(useStore.getState().paycheckOverrides).toContainEqual(otherOverride);
});

test("after the move December still counts the one-time bill as assigned", () => {
  useStore.setState({ incomeSources: [diner], expenses: [car], assignments: [carRow], paycheckOverrides: [] });
  useStore.getState().updateIncomeSource("diner", { firstPayDate: "2026-12-17" });
  const s = useStore.getState();
  const december = buildMonthGroups(s.incomeSources, s.expenses, s.assignments, s.paycheckOverrides, new Date(2026, 11, 18))[0];
  expect(december.assigned).toBe(420);
});

test("weekly to bi-weekly moves rows off the weeks that go away; a tie goes to the earlier paycheck", () => {
  // Bi-weekly from Dec 18: Dec 18, Jan 1
  useStore.getState().updateIncomeSource("diner", { payFrequency: "biweekly" });
  expect(row("a-car")?.payDate).toBe("2026-12-18");
  expect(row("a-car")?.paid).toBe(true);
  expect(carDueDate()).toBe("2026-12-18");
  expect(dinerOverrides()).toEqual([{ ...override, payDate: "2026-12-18" }]);
  expect(row("a-rent")?.payDate).toBe("2026-12-18");
});

test("a moved row never doubles one already on the target paycheck", () => {
  const rentThere: ExpenseAssignment = { id: "a-rent-18", expenseId: "rent", payDate: "2026-12-18", employerId: "diner" };
  seed({ assignments: [rentThere], paycheckOverrides: [{ sourceId: "diner", payDate: "2026-12-18", payAmount: 1000 }] });
  useStore.getState().updateIncomeSource("diner", { payFrequency: "biweekly" });
  expect(dinerOverrides()).toEqual([{ sourceId: "diner", payDate: "2026-12-18", payAmount: 1000 }]);
  const rentRows = useStore.getState().assignments.filter((a) => a.expenseId === "rent" && a.payDate === "2026-12-18");
  expect(rentRows).toEqual([rentThere]);
});

test("a moved bill replaces the skip marker on the target paycheck", () => {
  const marker: ExpenseAssignment = { id: "skip", expenseId: "rent", payDate: "2026-12-18", employerId: "diner", skipped: true };
  seed({ assignments: [marker] });
  useStore.getState().updateIncomeSource("diner", { payFrequency: "biweekly" });
  expect(row("skip")).toBeUndefined();
  expect(row("a-rent")).toEqual({ ...rentRow, payDate: "2026-12-18" });
});

test("a later first pay date moves the one-time bill to the first new paycheck", () => {
  useStore.getState().updateIncomeSource("diner", { firstPayDate: "2027-01-01" });
  expect(row("a-car")?.payDate).toBe("2027-01-01");
  expect(carDueDate()).toBe("2027-01-01");
});

test("a name or amount change moves nothing", () => {
  const before = useStore.getState();
  useStore.getState().updateIncomeSource("diner", { name: "Cafe", payAmount: 900 });
  const after = useStore.getState();
  expect(after.incomeSources[0]).toEqual({ ...diner, name: "Cafe", payAmount: 900 });
  expect(after.assignments).toBe(before.assignments);
  expect(after.paycheckOverrides).toBe(before.paycheckOverrides);
  expect(after.expenses).toBe(before.expenses);
});

// Weekly from Thu 2026-12-24: Dec 24, 31, Jan 7, ...
const gig: IncomeSource = { id: "gig", name: "Gig", payAmount: 300, payFrequency: "weekly", firstPayDate: "2026-12-24" };
const tax: Expense = { id: "tax", kind: "set-aside", payee: "Tax fund", amount: 50, isRecurring: true, incomeSourceId: "gig", goal: 600 };
const taxRows: ExpenseAssignment[] = ["2026-12-24", "2026-12-31", "2027-01-07"].map((payDate) => ({
  id: `a-tax-${payDate}`,
  expenseId: "tax",
  payDate,
  employerId: "gig",
  paid: true,
}));

function seedGoal(extra: { expenses?: Expense[]; assignments?: ExpenseAssignment[] } = {}) {
  useStore.setState({
    incomeSources: [gig],
    expenses: [tax, ...(extra.expenses ?? [])],
    assignments: [...taxRows, ...(extra.assignments ?? [])],
    paycheckOverrides: [{ sourceId: "gig", payDate: "2026-12-31", payAmount: 350 }],
  });
}

test("weekly to bi-weekly keeps a goal's saved amount", () => {
  seedGoal();
  // Bi-weekly from Dec 24: Dec 24, Jan 7. Dec 31 goes away and both neighbours already hold a mark
  useStore.getState().updateIncomeSource("gig", { payFrequency: "biweekly" });
  const { assignments } = useStore.getState();
  expect(savedSoFar(tax, assignments)).toBe(150);
  expect(assignments).toHaveLength(3);
  expect(row("a-tax-2026-12-31")).toEqual(taxRows[1]);
});

test("deleting the linked source keeps a goal's saved amount", () => {
  seedGoal();
  useStore.getState().deleteIncomeSource("gig");
  const s = useStore.getState();
  expect(savedSoFar(tax, s.assignments)).toBe(150);
  expect(s.expenses.find((e) => e.id === "tax")?.incomeSourceId).toBeUndefined();
  expect(s.paycheckOverrides).toEqual([]);
});

test("deleting a source still removes a bill's rows and a set-aside's unpaid and skipped rows", () => {
  const bill: Expense = { id: "power", payee: "Power", amount: 80, isRecurring: true, incomeSourceId: "gig" };
  seedGoal({
    expenses: [bill],
    assignments: [
      { id: "a-power", expenseId: "power", payDate: "2026-12-24", employerId: "gig", paid: true },
      { id: "a-tax-unpaid", expenseId: "tax", payDate: "2027-01-14", employerId: "gig" },
      { id: "a-tax-skipped", expenseId: "tax", payDate: "2027-01-21", employerId: "gig", skipped: true },
    ],
  });
  useStore.getState().deleteIncomeSource("gig");
  expect(useStore.getState().assignments).toEqual(taxRows);
});

const dinerRef = (payDate: string) => ({ payDate, sourceId: "diner" });
function assignedOn(payDate: string) {
  const s = useStore.getState();
  const paycheck = getPaycheck(diner, payDate);
  return paycheck ? buildPaycheckItem(diner, paycheck, s.expenses, s.assignments, s.paycheckOverrides).totalExpenses : 0;
}

test("moving an every-paycheck bill to another paycheck of its source is refused: the total assigned stays", () => {
  const before = useStore.getState().assignments;
  const total = assignedOn("2026-12-18") + assignedOn("2027-01-01");
  expect(total).toBe(200);
  useStore.getState().moveExpense("rent", dinerRef("2026-12-18"), dinerRef("2027-01-01"));
  expect(useStore.getState().assignments).toEqual(before);
  expect(assignedOn("2026-12-18") + assignedOn("2027-01-01")).toBe(total);
});

test("a paid mark and custom amount on the target's occurrence survive a move onto it", () => {
  useStore.getState().moveExpense("rent", dinerRef("2026-12-18"), dinerRef("2026-12-25"));
  expect(row("a-rent")).toEqual(rentRow);
  expect(useStore.getState().assignments.filter((a) => a.skipped)).toEqual([]);
});

test("a linked bill still moves to a paycheck without it, and back onto the one it left", () => {
  const otherRef = { payDate: "2026-12-18", sourceId: "other" };
  const rentRows = () => useStore.getState().assignments.filter((a) => a.expenseId === "rent" && a.payDate === "2026-12-18");
  useStore.getState().moveExpense("rent", dinerRef("2026-12-18"), otherRef);
  expect(rentRows().map(({ employerId, skipped }) => ({ employerId, skipped }))).toEqual([
    { employerId: "diner", skipped: true },
    { employerId: "other", skipped: undefined },
  ]);
  useStore.getState().moveExpense("rent", otherRef, dinerRef("2026-12-18"));
  expect(rentRows().map(({ employerId, skipped }) => ({ employerId, skipped }))).toEqual([
    { employerId: "diner", skipped: undefined },
  ]);
});
