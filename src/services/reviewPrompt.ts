import { useEffect } from "react";
import { AppState } from "react-native";
import { useNavigationContainerRef } from "expo-router";
import * as StoreReview from "expo-store-review";
import { IS_STORE_DEMO } from "@/services/pro";
import { useStore } from "@/store";
import { billKey, type BillRef } from "@/utils/paycheckBills";
import { budgetSize, isBudgetSetUp } from "@/utils/reviewPrompt";

/** Lets the success haptic and check mark land first, so the sheet never covers the tap that earned it. */
const ASK_DELAY_MS = 1500;

/** The root stack's route for the tabs; any other route on top is a form, sheet, paywall or Settings. */
const TABS_ROUTE = "(tabs)";

export type ReviewMoment = "bill-paid" | "paycheck-paid" | "setup-finished";

let navigation: ReturnType<typeof useNavigationContainerRef> | undefined;
let pending: ReturnType<typeof setTimeout> | undefined;

/** Called once in the root layout so a moment can see whether anything is open over the tabs. */
export function useReviewPromptNavigation() {
  const ref = useNavigationContainerRef();
  useEffect(() => {
    navigation = ref;
  }, [ref]);
}

interface RouteState {
  index?: number;
  routes: { name: string; state?: RouteState }[];
}

/** Expo Router nests the root layout's stack under `__root`, so go down to the stack that holds the tabs. */
function nothingOverTheTabs(): boolean {
  let state: RouteState | undefined = navigation?.isReady() ? navigation.getRootState() : undefined;
  while (state) {
    const focused: RouteState["routes"][number] | undefined = state.routes[state.index ?? state.routes.length - 1];
    if (state.routes.some((route) => route.name === TABS_ROUTE)) return focused?.name === TABS_ROUTE;
    state = focused?.state;
  }
  return false;
}

/**
 * The user just got what they came for: ask the store for the rating sheet and let it decide whether to
 * show it (iOS at most three times a year, Play by its own quota). No counters or cooldowns of our own.
 * Asks after a short delay (`delayMs`: longer after a change with an Undo toast, so the sheet never
 * hides Undo), and only if the app is in front, nothing is open over the tabs, and
 * `stillHolds` (the bill is still paid, the budget still set up) is true then, so an Undo cancels it.
 */
export function askForReview(moment: ReviewMoment, stillHolds: () => boolean, delayMs = ASK_DELAY_MS) {
  if (IS_STORE_DEMO) return;
  clearTimeout(pending);
  pending = setTimeout(async () => {
    pending = undefined;
    if (AppState.currentState !== "active" || !nothingOverTheTabs() || !stillHolds()) return;
    if (!(await StoreReview.isAvailableAsync().catch(() => false))) return;
    if (__DEV__) console.log(`[review] requestReview: ${moment}`);
    StoreReview.requestReview().catch(() => {});
  }, delayMs);
}

/** For `stillHolds`: this bill is still marked paid (not undone). */
export function isAssignmentPaid(assignmentId: string): boolean {
  return useStore.getState().assignments.some((a) => a.id === assignmentId && a.paid);
}

/** For `stillHolds`: these bills are all still paid on this paycheck (Mark all paid not undone). */
export function arePaidOnPaycheck(bills: BillRef[], payDate: string, sourceId: string): boolean {
  const paid = new Set(
    useStore
      .getState()
      .assignments.filter((a) => a.paid && !a.skipped && a.payDate === payDate && a.employerId === sourceId)
      .map((a) => billKey(a.expenseId, a.dueDate))
  );
  return bills.every((b) => paid.has(billKey(b.expenseId, b.dueDate)));
}

/** For `stillHolds`: income and bills are still set up. */
export function isSetUp(): boolean {
  return isBudgetSetUp(budgetSize(useStore.getState()));
}
