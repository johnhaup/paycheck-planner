import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";

import { loadBudget, saveBudgetChanges } from "@/db/budget";
import { migrate, SCHEMA_VERSION } from "@/db/migrations";
import { readSettings, writeSetting } from "@/db/settings";
import { openTestDatabase } from "@/db/testDatabase";

test("a new database migrates to the latest version and keeps settings", async () => {
  const file = new Database(":memory:");
  const db = openTestDatabase(file);
  await migrate(db);
  expect(file.query("PRAGMA user_version").get()).toEqual({ user_version: SCHEMA_VERSION });

  writeSetting(db, "hideCents", true);
  writeSetting(db, "hideCents", false);
  writeSetting(db, "reminders.daysBefore", 2);
  expect(readSettings(db)).toEqual({ hideCents: false, "reminders.daysBefore": 2 });
});

test("migrating twice changes nothing", async () => {
  const file = new Database(":memory:");
  const db = openTestDatabase(file);
  await migrate(db);
  await migrate(db);
  expect(file.query("PRAGMA user_version").get()).toEqual({ user_version: SCHEMA_VERSION });
});

test("a version 1 database keeps its assignments when the due date column is added", async () => {
  const file = new Database(":memory:");
  const db = openTestDatabase(file);
  await migrate(db, 1);
  file.exec(
    `INSERT INTO assignments (id, expense_id, pay_date, income_source_id, paid, amount, skipped, created_at, updated_at)
     VALUES ('a1', 'rent', '2026-11-15', 'job', 1, 40, NULL, 1, 1), ('a2', 'gym', '2026-11-15', 'job', NULL, NULL, 1, 2, 2)`
  );
  await migrate(db);
  expect(file.query("PRAGMA user_version").get()).toEqual({ user_version: SCHEMA_VERSION });
  const before = loadBudget(db);
  expect(before.assignments).toEqual([
    { id: "a1", expenseId: "rent", payDate: "2026-11-15", employerId: "job", paid: true, amount: 40 },
    { id: "a2", expenseId: "gym", payDate: "2026-11-15", employerId: "job", skipped: true },
  ]);
  const withDueDate = { ...before, assignments: [...before.assignments, { id: "a3", expenseId: "loan", payDate: "2027-04-15", employerId: "job", dueDate: "2027-04-30" }] };
  saveBudgetChanges(db, before, withDueDate, 3000);
  expect(loadBudget(db).assignments).toEqual(withDueDate.assignments);
});
