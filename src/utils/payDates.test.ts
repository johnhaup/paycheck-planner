import { expect, mock, test } from "bun:test";
import type { IncomeSource } from "@/types";

// The pay date helpers import the app's i18n and locale store, which load React Native; these tests need no strings
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const { getPaychecks, getPaychecksThrough, formatPayDate } = await import("@/utils/payDates");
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
