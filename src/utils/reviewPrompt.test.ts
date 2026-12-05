import { expect, test } from "bun:test";

import { budgetSize, finishesSetup, isBudgetSetUp } from "@/utils/reviewPrompt";

test("the budget size counts bills, not set-asides", () => {
  const expenses = [{}, { kind: "bill" }, { kind: "set-aside" }, {}];
  expect(budgetSize({ incomeSources: [{}], expenses })).toEqual({ incomeSources: 1, bills: 3 });
});

test("set up once there is income and three bills", () => {
  expect(isBudgetSetUp({ incomeSources: 1, bills: 3 })).toBe(true);
  expect(isBudgetSetUp({ incomeSources: 0, bills: 5 })).toBe(false);
  expect(isBudgetSetUp({ incomeSources: 2, bills: 2 })).toBe(false);
});

test("setup finishes on the save that completes it, from either side", () => {
  expect(finishesSetup({ incomeSources: 1, bills: 2 }, { incomeSources: 1, bills: 3 })).toBe(true);
  expect(finishesSetup({ incomeSources: 0, bills: 4 }, { incomeSources: 1, bills: 4 })).toBe(true);
  expect(finishesSetup({ incomeSources: 1, bills: 3 }, { incomeSources: 1, bills: 4 })).toBe(false);
  expect(finishesSetup({ incomeSources: 0, bills: 1 }, { incomeSources: 0, bills: 2 })).toBe(false);
});
