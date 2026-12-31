import { expect, test } from "bun:test";

import { checkExpenseForm, type ExpenseFormValues } from "@/utils/expenseForm";

const BILL = { isSetAside: false, hasDueDay: false, decimals: 2, decimal: "." as const };
const SET_ASIDE = { ...BILL, isSetAside: true };

function values(over: Partial<ExpenseFormValues>): ExpenseFormValues {
  return { payee: "Water", amount: "45", goal: "", link: "", dueDay: "", ...over };
}

test("a bill's fields come back trimmed and parsed", () => {
  expect(checkExpenseForm(values({ payee: " Water ", amount: "45,50", link: "citywater.com/pay" }), BILL)).toEqual({
    ok: true,
    payee: "Water",
    amount: 45.5,
    goal: undefined,
    link: "https://citywater.com/pay",
    dueDay: undefined,
  });
});

test("the first field that refuses is named, in the form's order", () => {
  expect(checkExpenseForm(values({ payee: " ", amount: "" }), BILL)).toMatchObject({
    field: "payee",
    message: "expenses.form.payeeRequired",
  });
  expect(checkExpenseForm(values({ payee: "" }), SET_ASIDE)).toMatchObject({ message: "expenses.form.nameRequired" });
  expect(checkExpenseForm(values({ amount: "0" }), BILL)).toMatchObject({ field: "amount" });
  expect(checkExpenseForm(values({ amount: "45.555" }), BILL)).toMatchObject({ field: "amount" });
  expect(checkExpenseForm(values({ link: "pay online" }), BILL)).toMatchObject({ field: "link" });
});

test("a set-aside takes a goal and no link; a bill takes a link and no goal", () => {
  expect(checkExpenseForm(values({ goal: "abc" }), SET_ASIDE)).toMatchObject({ field: "goal" });
  expect(checkExpenseForm(values({ goal: "500", link: "pay online" }), SET_ASIDE)).toMatchObject({
    ok: true,
    goal: 500,
    link: undefined,
  });
  expect(checkExpenseForm(values({ goal: "abc" }), BILL)).toMatchObject({ ok: true, goal: undefined });
});

test("the due day counts only while its field is in use, and must be a day of the month", () => {
  const withDueDay = { ...BILL, hasDueDay: true };
  expect(checkExpenseForm(values({ dueDay: "32" }), BILL)).toMatchObject({ ok: true, dueDay: undefined });
  expect(checkExpenseForm(values({ dueDay: "32" }), withDueDay)).toMatchObject({ field: "dueDay" });
  expect(checkExpenseForm(values({ dueDay: "1.5" }), withDueDay)).toMatchObject({ field: "dueDay" });
  expect(checkExpenseForm(values({ dueDay: " 18 " }), withDueDay)).toMatchObject({ ok: true, dueDay: 18 });
});

test("a set-aside that takes what is left needs no amount and saves as 0", () => {
  const noAmount = { ...SET_ASIDE, noAmount: true };
  expect(checkExpenseForm(values({ amount: "" }), SET_ASIDE)).toMatchObject({ field: "amount" });
  expect(checkExpenseForm(values({ amount: "" }), noAmount)).toMatchObject({ ok: true, amount: 0 });
  // Whatever was typed before the choice is not kept
  expect(checkExpenseForm(values({ amount: "250", goal: "900" }), noAmount)).toMatchObject({ ok: true, amount: 0, goal: 900 });
  expect(checkExpenseForm(values({ payee: "" }), noAmount)).toMatchObject({ field: "payee" });
});
