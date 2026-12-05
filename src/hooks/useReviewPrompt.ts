import { useEffect } from "react";
import { AppState } from "react-native";
import Constants from "expo-constants";
import { useIsFocused } from "expo-router";
import * as StoreReview from "expo-store-review";
import { IS_STORE_DEMO } from "@/services/pro";
import { useStore } from "@/store";
import { useReviewStore } from "@/stores/reviewStore";
import { localDay, shouldAskForReview, withOpenDay } from "@/utils/reviewPrompt";

/** Long enough for the paycheck to be on screen and read, so the sheet never covers the tap that opened it. */
const ASK_DELAY_MS = 2000;

/**
 * Counts the day a paycheck is opened and, on the third different day with income and three bills set
 * up, asks the system for the rating sheet. Only while this paycheck is still the focused screen (not
 * under the paywall, a form or a sheet) and the app is in front. Counts the ask, not whether it showed.
 */
export function useReviewPrompt(paycheckKey: string) {
  const focused = useIsFocused();

  useEffect(() => {
    if (!focused || IS_STORE_DEMO) return;
    const review = useReviewStore.getState();
    useReviewStore.setState({ openDays: withOpenDay(review.openDays, localDay(new Date())) });

    const timer = setTimeout(async () => {
      const { incomeSources, expenses } = useStore.getState();
      const budget = {
        incomeSources: incomeSources.length,
        bills: expenses.filter((e) => e.kind !== "set-aside").length,
      };
      const version = Constants.expoConfig?.version ?? "";
      const now = Date.now();
      if (!shouldAskForReview(useReviewStore.getState(), budget, version, now)) return;
      if (AppState.currentState !== "active") return;
      if (!(await StoreReview.isAvailableAsync().catch(() => false))) return;
      useReviewStore.setState({ openDays: [], askedVersion: version, askedAt: now });
      StoreReview.requestReview().catch(() => {});
    }, ASK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [focused, paycheckKey]);
}
