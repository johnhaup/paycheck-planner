import { expect, test } from "bun:test";
import type { Expense, ExpenseAssignment } from "@/types";
import { getRecentOneTimeExpenses } from "@/utils/recentOneTimeExpenses";

function oneTime(id: string, payee: string, amount: number, extra: Partial<Expense> = {}): Expense {
  return { id, payee, amount, isRecurring: false, ...extra };
}

function on(expenseId: string, payDate: string, employerId: string, extra: Partial<ExpenseAssignment> = {}): ExpenseAssignment {
  return { id: `a-${expenseId}`, expenseId, payDate, employerId, ...extra };
}

const payees = (list: ReturnType<typeof getRecentOneTimeExpenses>) => list.map((r) => `${r.expense.payee} ${r.amount}`);

test("this source's payees first, then other sources', each newest first", () => {
  const expenses = [
    oneTime("haircut", "Haircut", 30),
    oneTime("vet", "Vet", 80),
    oneTime("gift", "Gift", 50),
    oneTime("parking", "Parking", 12),
  ];
  const assignments = [
    on("haircut", "2026-12-05", "job"),
    on("vet", "2026-12-12", "side"),
    on("gift", "2026-12-01", "side"),
    on("parking", "2026-12-10", "job"),
  ];
  expect(payees(getRecentOneTimeExpenses(expenses, assignments, "job", "2026-12-19"))).toEqual([
    "Parking 12",
    "Haircut 30",
    "Vet 80",
    "Gift 50",
  ]);
  expect(payees(getRecentOneTimeExpenses(expenses, assignments, "side", "2026-12-19"))).toEqual([
    "Vet 80",
    "Gift 50",
    "Parking 12",
    "Haircut 30",
  ]);
});

test("one entry per payee, trimmed and case-insensitive, with its most recent amount", () => {
  const expenses = [
    oneTime("h1", "Haircut", 30),
    oneTime("h2", " haircut ", 35, { link: "https://example.com", kind: "set-aside" }),
    oneTime("h3", "HAIRCUT", 25),
  ];
  const assignments = [on("h1", "2026-11-21", "job"), on("h2", "2026-12-05", "job", { amount: 40 }), on("h3", "2026-11-07", "job")];
  const result = getRecentOneTimeExpenses(expenses, assignments, "job", "2026-12-19");
  expect(result).toHaveLength(1);
  expect(result[0].amount).toBe(40);
  expect(result[0].expense.id).toBe("h2");
});

test("leaves out payees on this paycheck and recurring bills; unassigned ones count by due date", () => {
  const expenses = [
    oneTime("haircut", "Haircut", 30),
    oneTime("haircut-now", "haircut", 30),
    oneTime("vet", "Vet", 80, { dueDate: "2026-11-01" }),
    { id: "rent", payee: "Rent", amount: 900, isRecurring: true },
  ];
  const assignments = [
    on("haircut", "2026-12-05", "job"),
    on("haircut-now", "2026-12-19", "job"),
    { ...on("rent", "2026-12-05", "job"), id: "a-rent" },
  ];
  expect(payees(getRecentOneTimeExpenses(expenses, assignments, "job", "2026-12-19"))).toEqual(["Vet 80"]);
  expect(getRecentOneTimeExpenses([], [], "job", "2026-12-19")).toEqual([]);
});
