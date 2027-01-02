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

// Semi-monthly on the 1st and 15th; a loan due every 2 weeks from Fri 2027-01-08: ..., Apr 2, Apr 16, Apr 30, May 14
const job: IncomeSource = { id: "job", name: "Job", payAmount: 2000, payFrequency: "semi-monthly", firstPayDate: "2026-11-01", semiMonthlyDays: [1, 15] };
const loan: Expense = { id: "loan", payee: "Car loan", amount: 100, isRecurring: true, incomeSourceId: "job", linkSchedule: "every-2-weeks", repeatStart: "2027-01-08" };
const jobRef = (payDate: string) => ({ payDate, sourceId: "job" });
function seedLoan(assignments: ExpenseAssignment[] = []) {
  useStore.setState({ incomeSources: [job], expenses: [loan], assignments, paycheckOverrides: [] });
}
function loanOn(payDate: string) {
  const s = useStore.getState();
  const source = s.incomeSources[0];
  const paycheck = getPaycheck(source, payDate);
  if (!paycheck) return undefined;
  return buildPaycheckItem(source, paycheck, s.expenses, s.assignments, s.paycheckOverrides).expenses.map(
    ({ dueDate, paid, amount }) => ({ dueDate, paid: !!paid, amount })
  );
}

test("marking one due date of an every-2-weeks bill paid leaves the other unpaid; Mark all paid takes both", () => {
  seedLoan();
  const id = useStore.getState().assignExpense("loan", "2027-04-15", "job", "2027-04-30");
  useStore.getState().togglePaid(id);
  // The paid one has a row of its own now and still comes second
  expect(loanOn("2027-04-15")).toEqual([
    { dueDate: "2027-04-16", paid: false, amount: 100 },
    { dueDate: "2027-04-30", paid: true, amount: 100 },
  ]);
  useStore.getState().markPaid(
    [{ expenseId: "loan", dueDate: "2027-04-16" }, { expenseId: "loan", dueDate: "2027-04-30" }],
    "2027-04-15",
    "job"
  );
  expect(useStore.getState().assignments.map(({ dueDate, paid, payDate }) => ({ dueDate, paid, payDate }))).toEqual([
    { dueDate: "2027-04-30", paid: true, payDate: "2027-04-15" },
    { dueDate: "2027-04-16", paid: true, payDate: "2027-04-15" },
  ]);
});

test("markPaid without a due date still marks and creates rows as before", () => {
  useStore.getState().markPaid([{ expenseId: "rent" }, { expenseId: "car" }], "2026-12-18", "diner");
  const rows = useStore.getState().assignments.filter((a) => a.payDate === "2026-12-18" && a.employerId === "diner");
  expect(rows.map(({ expenseId, paid, dueDate }) => ({ expenseId, paid, dueDate }))).toEqual([
    { expenseId: "rent", paid: true, dueDate: undefined },
    { expenseId: "car", paid: true, dueDate: undefined },
  ]);
});

test("moving one due date takes only that one, leaves no skip marker, and it can move back", () => {
  seedLoan([{ id: "a-30", expenseId: "loan", payDate: "2027-04-15", employerId: "job", dueDate: "2027-04-30", amount: 80 }]);
  useStore.getState().moveExpense("loan", jobRef("2027-04-15"), jobRef("2027-05-01"), "2027-04-30");
  expect(useStore.getState().assignments.filter((a) => a.skipped)).toEqual([]);
  expect(loanOn("2027-04-15")).toEqual([{ dueDate: "2027-04-16", paid: false, amount: 100 }]);
  expect(loanOn("2027-05-01")).toEqual([
    { dueDate: "2027-04-30", paid: false, amount: 80 },
    { dueDate: "2027-05-14", paid: false, amount: 100 },
  ]);
  // Onto the paycheck it is already on: refused
  const before = useStore.getState().assignments;
  useStore.getState().moveExpense("loan", jobRef("2027-05-01"), jobRef("2027-05-01"), "2027-04-30");
  expect(useStore.getState().assignments).toEqual(before);
  useStore.getState().moveExpense("loan", jobRef("2027-05-01"), jobRef("2027-04-15"), "2027-04-30");
  expect(loanOn("2027-04-15")).toEqual([
    { dueDate: "2027-04-16", paid: false, amount: 100 },
    { dueDate: "2027-04-30", paid: false, amount: 80 },
  ]);
  expect(loanOn("2027-05-01")).toEqual([{ dueDate: "2027-05-14", paid: false, amount: 100 }]);
  expect(useStore.getState().assignments.length).toBe(1);
});

test("a pay schedule change puts a paid due date on the new schedule's last paycheck on or before it", () => {
  seedLoan([{ id: "a-30", expenseId: "loan", payDate: "2027-04-15", employerId: "job", dueDate: "2027-04-30", paid: true }]);
  // Paid on the 10th and 25th instead: Apr 30 now belongs to Apr 25
  useStore.getState().updateIncomeSource("job", { semiMonthlyDays: [10, 25] });
  expect(row("a-30")).toEqual({ id: "a-30", expenseId: "loan", payDate: "2027-04-25", employerId: "job", dueDate: "2027-04-30", paid: true });
  expect(loanOn("2027-04-25")).toEqual([{ dueDate: "2027-04-30", paid: true, amount: 100 }]);
  expect(loanOn("2027-04-10")).toEqual([{ dueDate: "2027-04-16", paid: false, amount: 100 }]);
});

test("an every-2-weeks bill changed to monthly loses its due date rows from the paychecks; the old state brings them back", () => {
  seedLoan([{ id: "a-16", expenseId: "loan", payDate: "2027-04-15", employerId: "job", dueDate: "2027-04-16", paid: true }]);
  const before = useStore.getState().expenses;
  useStore.getState().updateExpense("loan", { linkSchedule: "monthly", repeatStart: undefined });
  expect(loanOn("2027-04-15")).toEqual([]);
  expect(loanOn("2027-04-01")).toEqual([{ dueDate: undefined, paid: false, amount: 100 }]);
  useStore.setState({ expenses: before });
  expect(loanOn("2027-04-15")).toEqual([
    { dueDate: "2027-04-16", paid: true, amount: 100 },
    { dueDate: "2027-04-30", paid: false, amount: 100 },
  ]);
});

// Bi-weekly from Sat 2026-12-26: Dec 26, Jan 9, Jan 23, Feb 6, Feb 20, ...
const work: IncomeSource = { id: "work", name: "Job", payAmount: 2000, payFrequency: "biweekly", firstPayDate: "2026-12-26" };
const lease: Expense = { id: "lease", payee: "Rent", amount: 1200, isRecurring: true, incomeSourceId: "work", linkSchedule: "monthly", dueDay: 10 };
function seedLease(expense: Expense = lease, source: IncomeSource = work) {
  useStore.setState({ incomeSources: [source], expenses: [expense], assignments: [], paycheckOverrides: [] });
}
function leaseOn(payDate: string) {
  const s = useStore.getState();
  const source = s.incomeSources[0];
  const paycheck = getPaycheck(source, payDate);
  if (!paycheck) throw new Error(`no paycheck on ${payDate}`);
  const item = buildPaycheckItem(source, paycheck, s.expenses, s.assignments, s.paycheckOverrides);
  return { paid: item.expenses.map((e) => !!e.paid), total: item.totalExpenses };
}
const NONE = { paid: [], total: 0 };
const UNPAID = { paid: [false], total: 1200 };
const PAID = { paid: [true], total: 1200 };

test("a paid monthly bill whose due day moves to another paycheck of the month stays in that month once", () => {
  seedLease();
  useStore.getState().markPaid([{ expenseId: "lease" }], "2027-01-09", "work");
  useStore.getState().updateExpense("lease", { dueDay: 25 });
  expect(leaseOn("2027-01-09")).toEqual(PAID);
  expect(leaseOn("2027-01-23")).toEqual(NONE);
  expect(leaseOn("2027-02-06")).toEqual(NONE);
  expect(leaseOn("2027-02-20")).toEqual(UNPAID);
  // And back: January keeps its one paid row, February follows the due day again
  useStore.getState().updateExpense("lease", { dueDay: 10 });
  expect(leaseOn("2027-01-09")).toEqual(PAID);
  expect(leaseOn("2027-01-23")).toEqual(NONE);
  expect(leaseOn("2027-02-06")).toEqual(UNPAID);
  expect(leaseOn("2027-02-20")).toEqual(NONE);
});

test("a paid monthly bill whose Which paycheck changes stays in that month once", () => {
  seedLease({ ...lease, dueDay: undefined, paycheckOrdinal: 0 });
  useStore.getState().markPaid([{ expenseId: "lease" }], "2027-01-09", "work");
  useStore.getState().updateExpense("lease", { paycheckOrdinal: "last" });
  expect(leaseOn("2027-01-09")).toEqual(PAID);
  expect(leaseOn("2027-01-23")).toEqual(NONE);
  expect(leaseOn("2027-02-06")).toEqual(NONE);
  expect(leaseOn("2027-02-20")).toEqual(UNPAID);
});

test("a monthly bill moved by hand within its month stays there once after its due day changes", () => {
  // Weekly from Fri 2026-12-18: due the 10th lands on Jan 8, due the 25th on Jan 22 and Feb 19
  seedLease({ ...lease, incomeSourceId: "diner" }, diner);
  useStore.getState().moveExpense("lease", dinerRef("2027-01-08"), dinerRef("2027-01-15"));
  useStore.getState().updateExpense("lease", { dueDay: 25 });
  expect(leaseOn("2027-01-08")).toEqual(NONE);
  expect(leaseOn("2027-01-15")).toEqual(UNPAID);
  expect(leaseOn("2027-01-22")).toEqual(NONE);
  expect(leaseOn("2027-02-19")).toEqual(UNPAID);
});

for (const [linkSchedule, next] of [
  ["quarterly", "2027-04-17"],
  ["semiannual", "2027-07-24"],
  ["yearly", "2028-01-22"],
] as const) {
  test(`a paid ${linkSchedule} bill whose due day changes stays in its month once`, () => {
    seedLease({ ...lease, linkSchedule, repeatStart: "2027-01-01" });
    useStore.getState().markPaid([{ expenseId: "lease" }], "2027-01-09", "work");
    useStore.getState().updateExpense("lease", { dueDay: 25 });
    expect(leaseOn("2027-01-09")).toEqual(PAID);
    expect(leaseOn("2027-01-23")).toEqual(NONE);
    expect(leaseOn("2027-02-20")).toEqual(NONE);
    expect(leaseOn(next)).toEqual(UNPAID);
  });
}

test("a payee edit leaves assignments alone and a price edit updates only the paid row", () => {
  seedLease();
  useStore.getState().markPaid([{ expenseId: "lease" }], "2027-01-09", "work");
  const before = useStore.getState().assignments;
  useStore.getState().updateExpense("lease", { payee: "New landlord" });
  expect(useStore.getState().assignments).toBe(before);
  useStore.getState().updateExpense("lease", { amount: 1300 });
  expect(useStore.getState().assignments).toEqual([{ ...before[0], amount: 1200 }]);
});

test("an every-paycheck bill given a due day gets no skip marker", () => {
  seedLease({ ...lease, linkSchedule: undefined, dueDay: undefined });
  useStore.getState().markPaid([{ expenseId: "lease" }], "2027-01-09", "work");
  useStore.getState().updateExpense("lease", { dueDay: 25 });
  expect(useStore.getState().assignments.filter((a) => a.skipped)).toEqual([]);
  expect(leaseOn("2027-01-23")).toEqual(UNPAID);
});

test("editing a linked bill preserves paid amounts and updates unpaid paycheck and month balances", () => {
  const bakery: IncomeSource = { ...diner, id: "bakery", name: "Bakery payroll", payAmount: 625.5, firstPayDate: "2026-12-26" };
  const power: Expense = { id: "power", payee: "Winter power", amount: 675.25, isRecurring: true, incomeSourceId: bakery.id };
  useStore.setState({ incomeSources: [bakery], expenses: [power], assignments: [], paycheckOverrides: [] });
  useStore.getState().markPaid([{ expenseId: power.id }], bakery.firstPayDate, bakery.id);
  useStore.getState().updateExpense(power.id, { amount: 575.25 });

  const s = useStore.getState();
  const [december, january] = buildMonthGroups(
    s.incomeSources, s.expenses, s.assignments, s.paycheckOverrides, new Date(2026, 11, 26), 1
  );
  expect(december.paychecks).toMatchObject([{
    payDate: "2026-12-26", paidCount: 1, remaining: -49.75, expenses: [{ paid: true, amount: 675.25 }],
  }]);
  expect(december.remaining).toBe(-49.75);
  expect(january.paychecks).toHaveLength(5);
  for (const check of january.paychecks) {
    expect(check.paidCount).toBe(0);
    expect(check.expenses).toMatchObject([{ amount: 575.25 }]);
    expect(check.expenses[0].paid).toBeFalsy();
    expect(check.remaining).toBe(50.25);
  }
  expect(january.remaining).toBe(251.25);
  expect(s.assignments).toHaveLength(1);
});

test("price edits preserve overrides, skips, unpaid rows and unrelated bills", () => {
  seed({ assignments: [
    { ...rentRow, id: "custom", payDate: "2027-01-01", paid: false },
    { ...rentRow, id: "open", payDate: "2027-01-08", paid: false, amount: undefined },
    { ...rentRow, id: "skip", payDate: "2027-01-15", skipped: true, amount: undefined },
  ] });
  const before = useStore.getState().assignments;
  useStore.getState().updateExpense("rent", { amount: 110 });
  expect(useStore.getState().assignments).toBe(before);
});

test("two due dates on one paycheck keep the price paid for each", () => {
  seedLoan();
  for (const [dueDate, amount] of [["2027-04-30", 90], ["2027-04-16", 80]] as const) {
    useStore.getState().markPaid([{ expenseId: "loan", dueDate }], "2027-04-15", "job");
    useStore.getState().updateExpense("loan", { amount });
  }
  expect(loanOn("2027-04-15")).toEqual([
    { dueDate: "2027-04-16", paid: true, amount: 90 },
    { dueDate: "2027-04-30", paid: true, amount: 100 },
  ]);
});

// Weekly 800 from Dec 18. Rent 100 and power 200 are linked; savings planned at 500 gives way, so each paycheck is exactly budgeted.
const power: Expense = { id: "power", payee: "Power", amount: 200, isRecurring: true, incomeSourceId: "diner" };
const cushion: Expense = { id: "cushion", kind: "set-aside", payee: "Cushion", amount: 500, isRecurring: true, incomeSourceId: "diner", flex: "shrink", goal: 2000 };

function seedCushion(flex?: Expense["flex"]) {
  useStore.setState({
    incomeSources: [diner],
    expenses: [rent, power, { ...cushion, flex, amount: flex === "remainder" ? 0 : 500 }],
    assignments: [],
    paycheckOverrides: [],
  });
}

function cushionOn(payDate: string) {
  const s = useStore.getState();
  const item = buildPaycheckItem(diner, getPaycheck(diner, payDate)!, s.expenses, s.assignments, s.paycheckOverrides);
  const { amount, plannedAmount, paid } = item.expenses.find((e) => e.expenseId === "cushion")!;
  return { amount, plannedAmount, paid: !!paid, left: item.remaining };
}

function setAmount(expenseId: string, payDate: string, amount: number | undefined) {
  const id = useStore.getState().assignments.find((a) => a.expenseId === expenseId && a.payDate === payDate)?.id
    ?? useStore.getState().assignExpense(expenseId, payDate, "diner");
  useStore.getState().setAssignmentAmount(id, amount);
  return id;
}

test("marking an adjusting set-aside set aside stores the amount it shows; later bill changes leave it and the goal counts it", () => {
  seedCushion("shrink");
  setAmount("power", "2026-12-18", 230);
  expect(cushionOn("2026-12-18")).toEqual({ amount: 470, plannedAmount: 500, paid: false, left: 0 });
  const id = useStore.getState().assignExpense("cushion", "2026-12-18", "diner");
  useStore.getState().togglePaid(id);
  expect(row(id)).toMatchObject({ paid: true, amount: 470, amountStored: true });

  setAmount("power", "2026-12-18", 300);
  useStore.getState().setPaycheckAmount("diner", "2026-12-18", 700);
  expect(cushionOn("2026-12-18")).toEqual({ amount: 470, plannedAmount: 500, paid: true, left: -170 });
  const saved = () => savedSoFar(useStore.getState().expenses.find((e) => e.id === "cushion")!, useStore.getState().assignments);
  expect(saved()).toBe(470);
  // Editing the set-aside itself does not rewrite it either
  useStore.getState().updateExpense("cushion", { amount: 600, flex: "absorb" });
  expect(saved()).toBe(470);

  // Unmarking returns it to following the paycheck: 700 - 100 - 300
  useStore.getState().updateExpense("cushion", { amount: 500, flex: "shrink" });
  useStore.getState().togglePaid(id);
  expect(row(id)).toEqual({ id, expenseId: "cushion", payDate: "2026-12-18", employerId: "diner", paid: false });
  expect(cushionOn("2026-12-18")).toEqual({ amount: 300, plannedAmount: 500, paid: false, left: 0 });
});

test("an amount typed on an adjusting set-aside survives marking and unmarking", () => {
  seedCushion("absorb");
  const id = setAmount("cushion", "2026-12-18", 450);
  useStore.getState().togglePaid(id);
  expect(row(id)).toEqual({ id, expenseId: "cushion", payDate: "2026-12-18", employerId: "diner", paid: true, amount: 450 });
  useStore.getState().togglePaid(id);
  expect(row(id)).toMatchObject({ paid: false, amount: 450 });
  expect(cushionOn("2026-12-18")).toEqual({ amount: 450, plannedAmount: undefined, paid: false, left: 50 });
  // Typing over a stored amount makes it a typed one
  useStore.getState().setAssignmentAmount(id, undefined);
  useStore.getState().togglePaid(id);
  expect(row(id)).toMatchObject({ paid: true, amount: 500, amountStored: true });
  useStore.getState().setAssignmentAmount(id, 480);
  useStore.getState().togglePaid(id);
  expect(row(id)).toMatchObject({ paid: false, amount: 480 });
  expect(row(id)?.amountStored).toBeUndefined();
});

test("Mark all paid stores the amount too, for a row it creates and for one already there", () => {
  seedCushion("remainder");
  setAmount("power", "2026-12-18", 150);
  useStore.getState().markPaid([{ expenseId: "rent" }, { expenseId: "power" }, { expenseId: "cushion" }], "2026-12-18", "diner");
  const made = useStore.getState().assignments.find((a) => a.expenseId === "cushion" && a.payDate === "2026-12-18");
  expect(made).toMatchObject({ paid: true, amount: 550, amountStored: true });
  // Bills get no stored amount
  expect(useStore.getState().assignments.find((a) => a.expenseId === "rent" && a.payDate === "2026-12-18")?.amount).toBeUndefined();

  const id = useStore.getState().assignExpense("cushion", "2026-12-25", "diner");
  useStore.getState().markPaid([{ expenseId: "cushion" }], "2026-12-25", "diner");
  expect(row(id)).toMatchObject({ paid: true, amount: 500, amountStored: true });
  expect(savedSoFar(useStore.getState().expenses[2], useStore.getState().assignments)).toBe(1050);
});

test("a set-aside marked before it was made adjusting keeps the amount it was saved at", () => {
  seedCushion();
  const id = useStore.getState().assignExpense("cushion", "2026-12-18", "diner");
  useStore.getState().togglePaid(id);
  expect(row(id)?.amount).toBeUndefined();
  setAmount("power", "2026-12-18", 300);
  useStore.getState().updateExpense("cushion", { flex: "remainder", amount: 0 });
  expect(row(id)).toMatchObject({ paid: true, amount: 500 });
  expect(cushionOn("2026-12-18")).toMatchObject({ amount: 500, left: -100 });
  // The paychecks not marked follow at once
  expect(cushionOn("2026-12-25")).toEqual({ amount: 500, plannedAmount: undefined, paid: false, left: 0 });
});

test("moving an adjusting set-aside's stored amount to another paycheck keeps it stored", () => {
  seedCushion("shrink");
  const id = useStore.getState().assignExpense("cushion", "2026-12-18", "diner");
  useStore.getState().togglePaid(id);
  useStore.getState().moveExpense("cushion", { payDate: "2026-12-18", sourceId: "diner" }, { payDate: "2026-12-25", sourceId: "other" });
  expect(useStore.getState().assignments.find((a) => a.expenseId === "cushion" && !a.skipped)).toMatchObject({
    payDate: "2026-12-25",
    employerId: "other",
    paid: true,
    amount: 500,
    amountStored: true,
  });
});

const { unpaidPayment, shouldAskAfterLink } = await import("@/utils/paymentLink");
const { getPaycheckBills } = await import("@/utils/paycheckBills");

test("only ask for an unpaid bill with Ask enabled and Auto-mark disabled", () => {
  for (const unpaid of [true, false]) {
    for (const ask of [true, false]) {
      for (const auto of [true, false]) {
        expect(shouldAskAfterLink(unpaid, ask, auto)).toBe([unpaid, ask, auto].join() === "true,true,false");
      }
    }
  }
});

test("payment uses the displayed amount, assigns once and only changes this paycheck", () => {
  const target = { expenseId: rent.id, payDate: diner.firstPayDate, sourceId: diner.id };
  expect(unpaidPayment(useStore.getState(), target)?.amount).toBe(100);
  expect(unpaidPayment(useStore.getState(), { ...target, sourceId: other.id })).toBeUndefined();
  useStore.getState().markPaid([{ ...target, editedAmount: 87.35 }], target.payDate, diner.id);
  const state = useStore.getState();
  expect(unpaidPayment(state, target)).toBeUndefined();
  expect(getPaycheckBills(state, target.payDate, diner.id).remaining).toBe(712.65);
  expect(row(rentRow.id)).toEqual(rentRow);
  expect(state.expenses.find((e) => e.id === rent.id)?.amount).toBe(100);
});

test("payment keeps zero, clears a default override and preserves an unedited one", () => {
  for (const editedAmount of [0, 100, undefined]) {
    seed();
    useStore.getState().togglePaid(rentRow.id);
    const target = { expenseId: rent.id, payDate: rentRow.payDate, sourceId: diner.id };
    expect(unpaidPayment(useStore.getState(), target)?.amount).toBe(50);
    useStore.getState().markPaid([{ ...target, editedAmount }], target.payDate, diner.id);
    expect(row(rentRow.id)?.amount).toBe(editedAmount === 100 ? undefined : editedAmount ?? 50);
    expect(row(rentRow.id)?.paid).toBe(true);
  }
});
