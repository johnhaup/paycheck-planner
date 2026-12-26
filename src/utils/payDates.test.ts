import { expect, mock, test } from "bun:test";
import type { Expense, IncomeSource } from "@/types";

// The pay date helpers import the app's i18n and locale store, which load React Native; these tests need no strings
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const {
  describePaySchedule,
  getPaychecks,
  getPaychecksThrough,
  formatPayDate,
  getPaycheck,
  isLocalDate,
  getTwoWeekDueDates,
  getTwoWeekPaycheckDate,
  getNextTwoWeekDue,
  getMonthlyCost,
  isEveryTwoWeeks,
  isTwoWeekDueDate,
  isExpenseLinkedToPaycheck,
} = await import("@/utils/payDates");
const { buildMonthGroups } = await import("@/utils/paycheckMonths");

const monthly = (firstPayDate: string): IncomeSource => ({
  id: "clinic",
  name: "Clinic",
  payAmount: 3200,
  payFrequency: "monthly",
  firstPayDate,
});
const today = new Date(2026, 11, 18);
const dates = (paychecks: { date: Date }[]) => paychecks.map((p) => formatPayDate(p.date));

test("a monthly source starting next month has no paycheck before its first pay date", () => {
  const source = monthly("2027-01-25");
  expect(dates(getPaychecks(source, today, 2))).toEqual(["2027-01-25", "2027-02-25"]);
  expect(dates(getPaychecksThrough(source, today, new Date(2027, 1, 28)))).toEqual(["2027-01-25", "2027-02-25"]);
  expect(getPaychecksThrough(source, today, new Date(2026, 11, 31))).toEqual([]);
});

test("a monthly source whose first pay date is today or past keeps its paychecks", () => {
  expect(dates(getPaychecks(monthly("2026-12-18"), today, 2))).toEqual(["2026-12-18", "2027-01-18"]);
  expect(dates(getPaychecks(monthly("2026-03-25"), today, 2))).toEqual(["2026-12-25", "2027-01-25"]);
  expect(dates(getPaychecksThrough(monthly("2026-01-31"), new Date(2026, 9, 1), new Date(2026, 11, 31)))).toEqual([
    "2026-10-31",
    "2026-11-30",
    "2026-12-31",
  ]);
});

test("Paychecks (and the payday reminders built from it) start in the first pay date's month", () => {
  for (const monthsBack of [undefined, 0, 6]) {
    const months = buildMonthGroups([monthly("2027-01-25")], [], [], [], today, 1, monthsBack);
    expect(months.map((m) => [m.key, m.income])).toEqual([
      ["2027-01", 3200],
      ["2027-02", 3200],
    ]);
  }
});

const semiMonthly = (days: [number, number], adjustToWorkday = false): IncomeSource => ({
  id: "retainer",
  name: "Retainer",
  payAmount: 2000,
  payFrequency: "semi-monthly",
  firstPayDate: "2026-12-01",
  semiMonthlyDays: days,
  adjustToWorkday,
});

test("a damaged saved schedule stays editable without creating paychecks or blocking other sources", () => {
  const broken = { ...semiMonthly([1, 15]), semiMonthlyDays: JSON.parse("[]") };
  expect(describePaySchedule(broken)).toBe("income.form.payDaysRange");
  expect(getPaychecks(broken, today, 1)).toEqual([]);
  expect(getPaychecksThrough(broken, today, new Date(2027, 0, 31))).toEqual([]);
  const valid = monthly("2026-12-25");
  expect(buildMonthGroups([broken, valid], [], [], [], today, 1, 0)).toEqual(
    buildMonthGroups([valid], [], [], [], today, 1, 0)
  );
  expect(broken.semiMonthlyDays).toEqual([]);
});

test("invalid dates cannot keep a bounded paycheck search running", () => {
  const invalid = new Date(NaN);
  expect(getPaychecksThrough(monthly("bad date"), today, today)).toEqual([]);
  expect(getPaychecksThrough(monthly("2026-01-01"), invalid, today)).toEqual([]);
  expect(getPaychecksThrough(monthly("2026-01-01"), today, invalid)).toEqual([]);
});

test("two pay days that clamp to one date in a short month stay two paychecks on two dates", () => {
  const february = (source: IncomeSource) =>
    getPaychecksThrough(source, new Date(2027, 1, 1), new Date(2027, 1, 28)).map((p) => [
      formatPayDate(p.date),
      p.ordinal,
      p.isLast,
    ]);
  expect(february(semiMonthly([30, 31]))).toEqual([
    ["2027-02-27", 0, false],
    ["2027-02-28", 1, true],
  ]);
  // Feb 28, 2027 is a Sunday: the last paycheck moves to Friday the 26th, the other to the day before
  expect(february(semiMonthly([30, 31], true))).toEqual([
    ["2027-02-25", 0, false],
    ["2027-02-26", 1, true],
  ]);
  expect(dates(getPaychecksThrough(semiMonthly([30, 31]), new Date(2027, 2, 1), new Date(2027, 3, 30)))).toEqual([
    "2027-03-30",
    "2027-03-31",
    "2027-04-29",
    "2027-04-30",
  ]);
});

test("no semi-monthly source ever has two paychecks on one date", () => {
  const sources = [
    semiMonthly([30, 31]),
    semiMonthly([30, 31], true),
    semiMonthly([29, 30], true),
    // A Saturday and its Sunday both shift to the Friday before
    semiMonthly([14, 15], true),
    // Saved before the form refused two equal days
    semiMonthly([15, 15]),
    semiMonthly([1, 1], true),
    // The last pay day and next month's 1st or 2nd both shift to the same Friday
    semiMonthly([1, 28], true),
    semiMonthly([1, 30], true),
    semiMonthly([1, 31], true),
    semiMonthly([2, 31], true),
    semiMonthly([1, 2], true),
    semiMonthly([1, 31]),
  ];
  for (const source of sources) {
    const all = dates(getPaychecksThrough(source, today, new Date(2031, 11, 31)));
    expect(new Set(all).size).toBe(all.length);
    expect(all).toEqual([...all].sort());
    const months = buildMonthGroups([source], [], [], [], today, 12);
    for (const month of months) {
      const keys = month.paychecks.map((p) => p.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  }
});

test("a month's last pay day moves back when next month's first shifts onto it", () => {
  // Sat Feb 28 2026 and Sun Mar 1 2026 are both paid Fri Feb 27
  const all = getPaychecksThrough(semiMonthly([1, 28], true), new Date(2026, 1, 1), new Date(2026, 2, 31));
  expect(all.map((p) => [formatPayDate(p.date), formatPayDate(p.month).slice(0, 7), p.ordinal])).toEqual([
    ["2026-02-26", "2026-02", 1],
    ["2026-02-27", "2026-03", 0],
    ["2026-03-27", "2026-03", 1],
  ]);
});

test("a one-time expense on a paycheck comes out of the month once", () => {
  const source = semiMonthly([15, 15]);
  const laptop = { id: "laptop", payee: "Laptop", amount: 500, isRecurring: false };
  const assignment = { id: "a1", expenseId: "laptop", payDate: "2027-01-15", employerId: source.id };
  const january = buildMonthGroups([source], [laptop], [assignment], [], today, 12).find((m) => m.key === "2027-01");
  expect(january?.paychecks.map((p) => [p.payDate, p.totalExpenses])).toEqual([
    ["2027-01-14", 0],
    ["2027-01-15", 500],
  ]);
  expect(january?.remaining).toBe(3500);
});

// Due every 2 weeks from Fri 2027-01-08: Dec 11, Dec 25, Jan 8, Jan 22, ..., Apr 2, Apr 16, Apr 30
const loanJob: IncomeSource = { id: "job", name: "Job", payAmount: 2000, payFrequency: "semi-monthly", firstPayDate: "2026-11-01", semiMonthlyDays: [1, 15] };
const loan: Expense = { id: "loan", payee: "Car loan", amount: 100, isRecurring: true, incomeSourceId: "job", linkSchedule: "every-2-weeks", repeatStart: "2027-01-08" };
function dueOn(source: IncomeSource, payDate: string, expense = loan) {
  const paycheck = getPaycheck(source, payDate);
  if (!paycheck) throw new Error(`no paycheck on ${payDate}`);
  return getTwoWeekDueDates(expense, source, paycheck);
}

test("every 2 weeks: each due date sits on the last semi-monthly paycheck on or before it, in both directions", () => {
  expect(dueOn(loanJob, "2027-01-01")).toEqual(["2027-01-08"]);
  expect(dueOn(loanJob, "2027-01-15")).toEqual(["2027-01-22"]);
  expect(dueOn(loanJob, "2027-04-01")).toEqual(["2027-04-02"]);
  expect(dueOn(loanJob, "2027-04-15")).toEqual(["2027-04-16", "2027-04-30"]);
  expect(dueOn(loanJob, "2026-12-15")).toEqual(["2026-12-25"]);
  expect(isTwoWeekDueDate(loan, "2026-12-25")).toBe(true);
  expect(isTwoWeekDueDate(loan, "2027-01-15")).toBe(false);
  expect(formatPayDate(getNextTwoWeekDue(loan, new Date(2026, 11, 12)))).toBe("2026-12-25");
  expect(formatPayDate(getNextTwoWeekDue(loan, new Date(2027, 0, 22)))).toBe("2027-01-22");
});

test("every 2 weeks: a year of semi-monthly paychecks carries each of the 26 due dates once", () => {
  const all = getPaychecksThrough(loanJob, new Date(2027, 0, 1), new Date(2027, 11, 31)).flatMap((p) =>
    getTwoWeekDueDates(loan, loanJob, p)
  );
  expect(all.length).toBe(26);
  expect(new Set(all).size).toBe(26);
  expect(all[0]).toBe("2027-01-08");
});

test("every 2 weeks: a bi-weekly source paid on the due dates has the bill once on every paycheck", () => {
  const biweekly: IncomeSource = { ...loanJob, payFrequency: "biweekly", firstPayDate: "2027-01-08", semiMonthlyDays: undefined };
  for (const p of getPaychecks(biweekly, new Date(2027, 0, 1), 8)) {
    expect(getTwoWeekDueDates(loan, biweekly, p)).toEqual([formatPayDate(p.date)]);
    expect(isExpenseLinkedToPaycheck(loan, "job", p, biweekly)).toBe(true);
  }
});

test("every 2 weeks: a monthly paycheck carries two or three due dates", () => {
  const monthlyJob: IncomeSource = { ...loanJob, payFrequency: "monthly", firstPayDate: "2027-01-01", semiMonthlyDays: undefined };
  expect(dueOn(monthlyJob, "2027-01-01")).toEqual(["2027-01-08", "2027-01-22"]);
  expect(dueOn(monthlyJob, "2027-04-01")).toEqual(["2027-04-02", "2027-04-16", "2027-04-30"]);
});

test("every 2 weeks: a due date before the first paycheck lands on none", () => {
  const late: IncomeSource = { ...loanJob, firstPayDate: "2027-01-15" };
  expect(getTwoWeekPaycheckDate(late, "2027-01-08")).toBeUndefined();
  expect(formatPayDate(getTwoWeekPaycheckDate(late, "2027-01-22") ?? new Date(0))).toBe("2027-01-15");
  expect(formatPayDate(getTwoWeekPaycheckDate(loanJob, "2027-04-30") ?? new Date(0))).toBe("2027-04-15");
});

test("every 2 weeks: the monthly cost counts 26 payments a year", () => {
  expect(getMonthlyCost(loan, loanJob)).toBeCloseTo(216.67, 2);
});

test("every 2 weeks: with a due day the bill goes by month, and set-asides and other sources' paychecks have none", () => {
  const withDueDay: Expense = { ...loan, dueDay: 20 };
  expect(isEveryTwoWeeks(withDueDay)).toBe(false);
  expect(getMonthlyCost(withDueDay, loanJob)).toBe(100);
  expect(isExpenseLinkedToPaycheck(withDueDay, "job", getPaycheck(loanJob, "2027-04-15"), loanJob)).toBe(true);
  expect(isExpenseLinkedToPaycheck(withDueDay, "job", getPaycheck(loanJob, "2027-04-01"), loanJob)).toBe(false);
  expect(dueOn(loanJob, "2027-04-15", withDueDay)).toEqual([]);
  expect(dueOn(loanJob, "2027-04-15", { ...loan, kind: "set-aside" })).toEqual([]);
  expect(dueOn({ ...loanJob, id: "other" }, "2027-04-15")).toEqual([]);
});

test("a pay date from a link counts only when it is a real day written YYYY-MM-DD (#523)", () => {
  for (const payDate of ["2026-12-25", "2028-02-29", "2026-01-01"]) {
    expect(isLocalDate(payDate)).toBe(true);
  }
  for (const payDate of ["abc", "2026-12-25\\", "2026-13-45", "2026-02-30", "2027-02-29", "2026-1-5", "", " 2026-12-25", undefined, ["2026-12-25", "2026-12-26"]]) {
    expect(isLocalDate(payDate)).toBe(false);
  }
});

// 1 and 15 with Adjust to workday: 1 May 2027 is a Saturday, so May's 1st is paid Fri Apr 30 (#529)
const clinic: IncomeSource = { ...semiMonthly([1, 15], true), id: "clinic", firstPayDate: "2026-12-01" };
const onFirst = (linkSchedule: Expense["linkSchedule"], repeatStart: string, extra: Partial<Expense> = {}): Expense => ({
  id: "bill",
  payee: "Bill",
  amount: 100,
  isRecurring: true,
  incomeSourceId: clinic.id,
  linkSchedule,
  paycheckOrdinal: 0,
  repeatStart,
  ...extra,
});
const landsOn = (expense: Expense, source: IncomeSource, from: Date, until: Date) =>
  dates(getPaychecksThrough(source, from, until).filter((p) => isExpenseLinkedToPaycheck(expense, source.id, p, source)));
const fridayOnOrBefore = (date: Date) => {
  const back = date.getDay() === 6 ? 1 : date.getDay() === 0 ? 2 : 0;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - back);
};

test("a bill on the 1st slot lands once per month it repeats in when the 1st is paid the Friday before (#529)", () => {
  const schedules = [["monthly", 1], ["quarterly", 3], ["semiannual", 6], ["yearly", 12]] as const;
  for (const [schedule, every] of schedules) {
    // First month April (the 1st is a Thursday) and May (paid Apr 30); August 2027 is paid Jul 30
    for (const startMonth of [3, 4, 7]) {
      const expected: string[] = [];
      for (let i = 0; i < 24; i++) {
        if ((((i - startMonth) % every) + every) % every === 0) {
          expected.push(formatPayDate(fridayOnOrBefore(new Date(2027, i, 1))));
        }
      }
      const start = formatPayDate(new Date(2027, startMonth, 1));
      // From Thu Dec 31, 2026, so a 1st paid in the month before would not be cut off; Jan 2029's is Mon Jan 1
      const landed = landsOn(onFirst(schedule, start), clinic, new Date(2026, 11, 31), new Date(2028, 11, 31));
      expect([schedule, startMonth, landed]).toEqual([schedule, startMonth, expected]);
    }
  }
});

test("the ticket's yearly bills are each budgeted once in 2027 (#529)", () => {
  const taxprep = onFirst("yearly", "2027-04-01", { id: "taxprep", amount: 240 });
  const registration = onFirst("yearly", "2027-05-01", { id: "registration", amount: 180 });
  const year = [new Date(2027, 0, 1), new Date(2027, 11, 31)] as const;
  expect(landsOn(taxprep, clinic, ...year)).toEqual(["2027-04-01"]);
  expect(landsOn(registration, clinic, ...year)).toEqual(["2027-04-30"]);
  const months = buildMonthGroups([clinic], [taxprep, registration], [], [], new Date(2026, 11, 26), 12);
  const april = months.find((m) => m.key === "2027-04");
  expect(april?.paychecks.map((p) => [p.payDate, p.totalExpenses])).toEqual([
    ["2027-04-01", 240],
    ["2027-04-15", 0],
    ["2027-04-30", 180],
  ]);
  expect(months.find((m) => m.key === "2027-05")?.paychecks.map((p) => [p.payDate, p.totalExpenses])).toEqual([
    ["2027-05-14", 0],
  ]);
});

test("a due day picks among the paychecks scheduled in its month (#529)", () => {
  const dueOnDay = (dueDay: number) => onFirst("monthly", "2027-01-01", { dueDay, paycheckOrdinal: undefined });
  const spring = [new Date(2027, 3, 1), new Date(2027, 4, 31)] as const;
  // May's paychecks are Apr 30 and May 14: a bill due the 5th is paid from Apr 30, not after it is due
  expect(landsOn(dueOnDay(5), clinic, ...spring)).toEqual(["2027-04-01", "2027-04-30"]);
  expect(landsOn(dueOnDay(20), clinic, ...spring)).toEqual(["2027-04-15", "2027-05-14"]);
  // Apr 30 is May's paycheck, so April's bill due the 30th stays on Apr 15
  expect(landsOn(dueOnDay(30), clinic, ...spring)).toEqual(["2027-04-15", "2027-05-14"]);
  // Paid from the first paycheck on: one that is itself the Friday before the 1st still counts
  const startsShifted: IncomeSource = { ...clinic, firstPayDate: "2027-04-30" };
  expect(landsOn(dueOnDay(5), startsShifted, ...spring)).toEqual(["2027-04-30"]);
});

test("without Adjust to workday, and weekly, bi-weekly and monthly, a paycheck's month is its date's month (#529)", () => {
  const sources: IncomeSource[] = [
    semiMonthly([1, 15]),
    semiMonthly([30, 31]),
    { ...loanJob, payFrequency: "weekly", firstPayDate: "2027-01-01", semiMonthlyDays: undefined },
    { ...loanJob, payFrequency: "biweekly", firstPayDate: "2027-01-08", semiMonthlyDays: undefined },
    monthly("2027-01-31"),
  ];
  for (const source of sources) {
    const paychecks = getPaychecksThrough(source, new Date(2027, 0, 1), new Date(2028, 11, 31));
    expect(paychecks.length).toBeGreaterThan(23);
    for (const p of paychecks) {
      expect(formatPayDate(p.month)).toBe(formatPayDate(new Date(p.date.getFullYear(), p.date.getMonth(), 1)));
    }
  }
  // 1 and 15 unadjusted: the 1st slot is the 1st of each repeat month
  const plain: IncomeSource = { ...semiMonthly([1, 15]), id: clinic.id };
  expect(landsOn(onFirst("quarterly", "2027-05-01"), plain, new Date(2027, 0, 1), new Date(2027, 11, 31))).toEqual([
    "2027-02-01",
    "2027-05-01",
    "2027-08-01",
    "2027-11-01",
  ]);
});
