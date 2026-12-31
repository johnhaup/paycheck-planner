import { expect, mock, test } from "bun:test";

let contents = "";
mock.module("expo-document-picker", () => ({
  getDocumentAsync: async () => ({ canceled: false, assets: [{ uri: "backup.json" }] }),
}));
mock.module("expo-file-system", () => ({
  Paths: {},
  File: class {
    async text() {
      return contents;
    }
  },
}));
mock.module("expo-sharing", () => ({}));
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
const { pickBackup } = await import("@/utils/backup");

const job = { id: "job", name: "Job", payAmount: 2000, payFrequency: "semi-monthly", firstPayDate: "2026-11-01" };

async function pick(incomeSources: unknown[]) {
  const data = { incomeSources, expenses: [], assignments: [], paycheckOverrides: [] };
  contents = JSON.stringify({ app: "paycheck-planner", version: 1, ...data });
  return pickBackup();
}

test("a single damaged pay schedule refuses the whole backup before replacement", async () => {
  for (const semiMonthlyDays of [[], [1], [1, 2, 3], [1.5, 15], [0, 15], [1, 32], [1, "15"], "1, 15"]) {
    expect(await pick([job, { ...job, id: "bad", semiMonthlyDays }])).toEqual({ status: "invalid" });
  }
  for (const source of [null, {}, { ...job, payFrequency: "daily" }, { ...job, firstPayDate: "2026-02-30" }]) {
    expect(await pick([source])).toEqual({ status: "invalid" });
  }
});

test("version 1 backups keep optional, equal and reversed pay days", async () => {
  for (const source of [job, { ...job, semiMonthlyDays: [15, 15] }, { ...job, semiMonthlyDays: [31, 1] }]) {
    expect(await pick([source])).toMatchObject({ status: "ok", data: { incomeSources: [source] } });
  }
  expect(await pick([])).toMatchObject({ status: "ok" });
});

test("a backup from before adjusting set-asides restores them as staying the same; a newer one keeps the choice", async () => {
  const { getFlex } = await import("@/utils/paycheckAmounts");
  const old = { id: "save", kind: "set-aside", payee: "Savings", amount: 500, isRecurring: true };
  const row = { id: "a1", expenseId: "save", payDate: "2026-11-15", employerId: "job", paid: true, amount: 470, amountStored: true };
  const data = { incomeSources: [job], expenses: [old, { ...old, id: "flex", flex: "absorb" }], assignments: [row], paycheckOverrides: [] };
  contents = JSON.stringify({ app: "paycheck-planner", version: 1, ...data });
  const result = await pickBackup();
  if (result.status !== "ok") throw new Error(result.status);
  expect(result.data.expenses.map(getFlex)).toEqual([undefined, "absorb"]);
  expect(result.data.assignments).toEqual([row]);
});
