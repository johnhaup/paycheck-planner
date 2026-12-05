/** Bills set up before the budget counts as working for the user. */
export const BILLS_TO_ASK = 3;

export interface BudgetSize {
  incomeSources: number;
  /** Bills only; set-asides do not count */
  bills: number;
}

/** How much of a budget exists, read from the items themselves. */
export function budgetSize(state: {
  incomeSources: readonly unknown[];
  expenses: readonly { kind?: string }[];
}): BudgetSize {
  return {
    incomeSources: state.incomeSources.length,
    bills: state.expenses.filter((e) => e.kind !== "set-aside").length,
  };
}

/** Income and at least three bills. */
export function isBudgetSetUp(size: BudgetSize): boolean {
  return size.incomeSources >= 1 && size.bills >= BILLS_TO_ASK;
}

/** The save that took the budget from not set up to set up: the end of setting up income and bills. */
export function finishesSetup(before: BudgetSize, after: BudgetSize): boolean {
  return !isBudgetSetUp(before) && isBudgetSetUp(after);
}
