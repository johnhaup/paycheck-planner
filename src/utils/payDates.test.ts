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
