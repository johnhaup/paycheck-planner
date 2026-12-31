import { expect, mock, test } from "bun:test";

mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const { buildDemoData, buildStoreDemoData } = await import("@/utils/demoData");
const { getPaychecks, isExpenseLinkedToPaycheck } = await import("@/utils/payDates");

test("the store can show Brightline before month end without moving the sample user's Friday", () => {
  const today = new Date(2026, 11, 30, 13);
  expect(buildDemoData(today).incomeSources[0].firstPayDate).toBe("2027-01-01");
  const store = buildStoreDemoData(today);
  expect(store.incomeSources[0].firstPayDate).toBe("2026-12-30");
  expect(store.assignments.find((a) => a.expenseId === "demo-registration")?.payDate).toBe("2026-12-30");
});

test("the monthly Brightline bills land on its next paycheck, also a month's third one", () => {
  for (const today of [new Date(2026, 11, 18, 13), new Date(2026, 11, 30, 13), new Date(2027, 0, 5, 13)]) {
    const { incomeSources: [brightline], expenses } = buildStoreDemoData(today);
    const [next] = getPaychecks(brightline, new Date(today.getFullYear(), today.getMonth(), today.getDate()), 1);
    for (const id of ["demo-car", "demo-internet"]) {
      const expense = expenses.find((e) => e.id === id);
      expect(expense && isExpenseLinkedToPaycheck(expense, brightline.id, next, brightline)).toBe(true);
    }
  }
});
