import { expect, mock, test } from "bun:test";

mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const { buildDemoData, buildStoreDemoData } = await import("@/utils/demoData");

test("the store can show Brightline before month end without moving the sample user's Friday", () => {
  const today = new Date(2026, 11, 30, 13);
  expect(buildDemoData(today).incomeSources[0].firstPayDate).toBe("2027-01-01");
  const store = buildStoreDemoData(today);
  expect(store.incomeSources[0].firstPayDate).toBe("2026-12-30");
  expect(store.assignments.find((a) => a.expenseId === "demo-registration")?.payDate).toBe("2026-12-30");
});
