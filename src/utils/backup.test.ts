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
