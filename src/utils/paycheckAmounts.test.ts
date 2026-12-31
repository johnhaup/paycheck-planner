import { expect, test } from "bun:test";
import type { Expense, ExpenseFlex } from "@/types";
import { getFlex, getPayAmount, getPaycheckAmounts, plannedAmount } from "@/utils/paycheckAmounts";

const PAY = 2000;
const rent: Expense = { id: "rent", payee: "Rent", amount: 1100, isRecurring: true };
const power: Expense = { id: "power", payee: "Power", amount: 400, isRecurring: true };
const repair: Expense = { id: "repair", payee: "Repair", amount: 60, isRecurring: false };
const savings = (flex?: ExpenseFlex, id = "save"): Expense => ({
  id,
  kind: "set-aside",
  payee: "Savings",
  // One that takes what is left has no planned amount
  amount: flex === "remainder" ? 0 : 500,
  isRecurring: true,
  flex,
});

/** Rent, power and savings planned at 500 on a 2000 paycheck: exactly budgeted. `power` is power's amount here. */
function savingsWith(flex: ExpenseFlex | undefined, power_?: number, pay = PAY, own?: { amount: number; amountStored?: boolean }) {
  const save = savings(flex);
  const rows = [{ expense: rent }, { expense: power, amount: power_ }, { expense: save, ...own }];
  const amounts = getPaycheckAmounts(rows, [rent, power, save], pay, PAY);
  return { ...amounts[2], left: pay - amounts.reduce((sum, a) => sum + a.amount, 0) };
}

test("a set-aside that stays the same keeps its planned amount whatever the paycheck does", () => {
  expect(savingsWith(undefined, 430)).toEqual({ amount: 500, left: -30 });
  expect(savingsWith(undefined, 380)).toEqual({ amount: 500, left: 20 });
});

test("a bill costing 30 more lowers all three modes to 470 and shows what was planned", () => {
  expect(savingsWith("shrink", 430)).toEqual({ amount: 470, planned: 500, left: 0 });
  expect(savingsWith("absorb", 430)).toEqual({ amount: 470, planned: 500, left: 0 });
  // Nothing was planned for one that takes what is left
  expect(savingsWith("remainder", 430)).toEqual({ amount: 470, left: 0 });
});

test("a bill costing 20 less: shrink stays 500 with 20 left, absorb and remainder take it", () => {
  expect(savingsWith("shrink", 380)).toEqual({ amount: 500, left: 20 });
  expect(savingsWith("absorb", 380)).toEqual({ amount: 520, planned: 500, left: 0 });
  expect(savingsWith("remainder", 380)).toEqual({ amount: 520, left: 0 });
});

test("an exactly budgeted paycheck shows the planned amount and nothing beside it", () => {
  for (const flex of ["shrink", "absorb", "remainder"] as const) {
    expect(savingsWith(flex)).toEqual({ amount: 500, left: 0 });
  }
});

test("the amount never goes below 0", () => {
  expect(savingsWith("shrink", 1000)).toEqual({ amount: 0, planned: 500, left: -100 });
  expect(savingsWith("absorb", 1000)).toEqual({ amount: 0, planned: 500, left: -100 });
  expect(savingsWith("remainder", 1000)).toEqual({ amount: 0, left: -100 });
});

test("an amount typed on the set-aside itself wins over the computed one", () => {
  for (const flex of ["shrink", "absorb", "remainder"] as const) {
    expect(savingsWith(flex, 430, PAY, { amount: 490 })).toEqual({ amount: 490, left: -20 });
  }
});

test("an amount stored by marking it set aside stays, and still shows what was planned", () => {
  expect(savingsWith("shrink", 460, PAY, { amount: 470, amountStored: true })).toEqual({ amount: 470, planned: 500, left: -30 });
  expect(savingsWith("shrink", 400, PAY, { amount: 500, amountStored: true })).toEqual({ amount: 500, left: 0 });
  expect(savingsWith("remainder", 400, PAY, { amount: 470, amountStored: true })).toEqual({ amount: 470, left: 30 });
});

test("this paycheck's own pay counts: a smaller one lowers it, a larger one raises absorb and remainder", () => {
  expect(savingsWith("shrink", undefined, 1900)).toEqual({ amount: 400, planned: 500, left: 0 });
  expect(savingsWith("absorb", undefined, 1900)).toEqual({ amount: 400, planned: 500, left: 0 });
  expect(savingsWith("remainder", undefined, 1900)).toEqual({ amount: 400, left: 0 });
  expect(savingsWith("shrink", undefined, 2100)).toEqual({ amount: 500, left: 100 });
  expect(savingsWith("absorb", undefined, 2100)).toEqual({ amount: 600, planned: 500, left: 0 });
  expect(savingsWith("remainder", undefined, 2100)).toEqual({ amount: 600, left: 0 });
});

test("a one-time expense has no usual amount: shrink and remainder give way to it, absorb does not", () => {
  const amountOf = (flex: ExpenseFlex) => {
    const save = savings(flex);
    return getPaycheckAmounts(
      [{ expense: rent }, { expense: power }, { expense: repair }, { expense: save }],
      [rent, power, repair, save],
      PAY,
      PAY
    )[3];
  };
  expect(amountOf("shrink")).toEqual({ amount: 440, planned: 500 });
  expect(amountOf("remainder")).toEqual({ amount: 440 });
  expect(amountOf("absorb")).toEqual({ amount: 500 });
});

test("with two adjusting set-asides only the first in bill-list order adjusts, whatever the row order", () => {
  const first = savings("shrink", "first");
  const second = savings("absorb", "second");
  const leftover = savings("remainder", "leftover");
  const expenses = [rent, first, power, second, leftover];
  // 1100 + 30 + 500 (second, planned) + 0 (leftover) leaves 370 of the first's 500
  const rows = [{ expense: leftover }, { expense: second }, { expense: rent }, { expense: power, amount: 30 }, { expense: first }];
  expect(getPaycheckAmounts(rows, expenses, PAY, PAY)).toEqual([
    { amount: 0 },
    { amount: 500 },
    { amount: 1100 },
    { amount: 30 },
    { amount: 370, planned: 500 },
  ]);
  // The first one's typed amount wins, and no other takes its place
  const typed = rows.map((row) => (row.expense === first ? { ...row, amount: 100 } : row));
  expect(getPaycheckAmounts(typed, expenses, PAY, PAY).map((a) => a.amount)).toEqual([0, 500, 1100, 30, 100]);
});

test("a bill never adjusts, and neither does a set-aside with a value this version does not know", () => {
  const bill: Expense = { ...savings("shrink"), kind: undefined };
  const unknown = { ...savings(), flex: "double" } as unknown as Expense;
  expect(getFlex(bill)).toBeUndefined();
  expect(getFlex(unknown)).toBeUndefined();
  expect(getPaycheckAmounts([{ expense: rent, amount: 1900 }, { expense: bill }], [rent, bill], PAY, PAY)[1]).toEqual({ amount: 500 });
});

test("a row whose expense is gone counts as 0, and cents do not drift", () => {
  const save = savings("remainder");
  const dime: Expense = { ...power, amount: 0.1 };
  const rows = [{ expense: undefined }, { expense: dime }, { expense: dime, amount: 0.2 }, { expense: save }];
  expect(getPaycheckAmounts(rows, [dime, save], 1, 1).map((a) => a.amount)).toEqual([0, 0.1, 0.2, 0.7]);
});

test("the planned amount of one that takes what is left is 0; a pay override replaces the usual pay", () => {
  expect(plannedAmount({ ...savings("remainder"), amount: 300 })).toBe(0);
  expect(plannedAmount(savings("absorb"))).toBe(500);
  const source = { id: "job", name: "Job", payAmount: PAY, payFrequency: "weekly" as const, firstPayDate: "2026-12-18" };
  const overrides = [{ sourceId: "job", payDate: "2026-12-25", payAmount: 1900 }];
  expect(getPayAmount(source, "2026-12-25", overrides)).toBe(1900);
  expect(getPayAmount(source, "2026-12-18", overrides)).toBe(PAY);
});
