import { expect, mock, test } from "bun:test";
import type { Expense, ExpenseAssignment, IncomeSource } from "@/types";

// The pay date helpers import the app's i18n and locale store, which load React Native; these tests need no strings
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const { incomeSourceData } = await import("@/utils/incomeSourceData");
const { buildMonthGroups, PAST_MONTHS } = await import("@/utils/paycheckMonths");
const { parseLocalDate } = await import("@/utils/payDates");

const TODAY = parseLocalDate("2026-12-18");
// As the sample data: semi-monthly on the 15th and 30th, started on the 15th of this month
const mesa: IncomeSource = {
  id: "mesa",
  name: "Mesa Health",
  payAmount: 2150,
  payFrequency: "semi-monthly",
  firstPayDate: "2026-12-15",
  semiMonthlyDays: [15, 30],
  adjustToWorkday: false,
};
const phone: Expense = { id: "phone", payee: "Phone", amount: 85, isRecurring: true };
const paidPhone: ExpenseAssignment = { id: "a1", expenseId: "phone", payDate: "2026-12-15", employerId: "mesa", paid: true };

const form = (extra: Partial<Parameters<typeof incomeSourceData>[0]> = {}) => ({
  name: mesa.name,
  payAmount: mesa.payAmount,
  frequency: mesa.payFrequency,
  firstPayDate: parseLocalDate(mesa.firstPayDate),
  semiMonthlyDays: mesa.semiMonthlyDays!,
  adjustToWorkday: false,
  ...extra,
});

test("a new semi-monthly source starts today", () => {
  expect(incomeSourceData(form(), undefined, TODAY).firstPayDate).toBe("2026-12-18");
});

test("saving a semi-monthly source repairs a damaged hidden first pay date", () => {
  expect(incomeSourceData(form(), { ...mesa, firstPayDate: "broken" }, TODAY).firstPayDate).toBe("2026-12-18");
});

test("renaming or a raise keeps a semi-monthly source's first pay date", () => {
  const renamed = incomeSourceData(form({ name: "Mesa Health Inc" }), mesa, TODAY);
  expect({ ...renamed, id: mesa.id }).toEqual({ ...mesa, name: "Mesa Health Inc" });
  expect(incomeSourceData(form({ payAmount: 2300 }), mesa, TODAY).firstPayDate).toBe("2026-12-15");
});

test("switching to semi-monthly keeps the previous first pay date", () => {
  const weekly: IncomeSource = { ...mesa, payFrequency: "weekly", firstPayDate: "2026-11-06", semiMonthlyDays: undefined };
  const data = incomeSourceData(form({ firstPayDate: parseLocalDate(weekly.firstPayDate) }), weekly, TODAY);
  expect(data.firstPayDate).toBe("2026-11-06");
});

test("other frequencies save the date picked in the form", () => {
  const data = incomeSourceData(form({ frequency: "monthly", firstPayDate: parseLocalDate("2026-12-01") }), mesa, TODAY);
  expect(data).toMatchObject({ firstPayDate: "2026-12-01", semiMonthlyDays: undefined, adjustToWorkday: undefined });
});

test("after a rename this month's earlier paycheck keeps its paid bill and its share of the totals", () => {
  const edited: IncomeSource = { ...mesa, ...incomeSourceData(form({ name: "Mesa Health Inc" }), mesa, TODAY) };
  const [december] = buildMonthGroups([edited], [phone], [paidPhone], [], TODAY, 1, PAST_MONTHS.free);
  expect(december.paychecks.map((p) => p.payDate)).toEqual(["2026-12-15", "2026-12-30"]);
  expect(december.paychecks[0].expenses).toMatchObject([{ expenseId: "phone", paid: true }]);
  expect(december.income).toBe(4300);
  expect(december.assigned).toBe(85);
});
