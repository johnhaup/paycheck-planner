import { expect, test } from "bun:test";

import { localDay, shouldAskForReview, withOpenDay } from "@/utils/reviewPrompt";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 4, 12).getTime();
const READY = { incomeSources: 1, bills: 3 };
const THREE_DAYS = ["2026-12-01", "2026-12-03", "2026-12-04"];

test("an open day is counted once per day and only the last three are kept", () => {
  expect(withOpenDay([], "2026-12-01")).toEqual(["2026-12-01"]);
  expect(withOpenDay(["2026-12-01"], "2026-12-01")).toEqual(["2026-12-01"]);
  expect(withOpenDay(THREE_DAYS, "2026-12-05")).toEqual(["2026-12-03", "2026-12-04", "2026-12-05"]);
  expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});

test("asks on the third different day once the budget is set up", () => {
  expect(shouldAskForReview({ openDays: THREE_DAYS }, READY, "1.2.0", NOW)).toBe(true);
  expect(shouldAskForReview({ openDays: THREE_DAYS.slice(1) }, READY, "1.2.0", NOW)).toBe(false);
});

test("never before there is income and three bills", () => {
  expect(shouldAskForReview({ openDays: THREE_DAYS }, { incomeSources: 0, bills: 5 }, "1.2.0", NOW)).toBe(false);
  expect(shouldAskForReview({ openDays: THREE_DAYS }, { incomeSources: 2, bills: 2 }, "1.2.0", NOW)).toBe(false);
});

test("at most once per version and not again within 120 days", () => {
  const asked = { openDays: THREE_DAYS, askedVersion: "1.2.0", askedAt: NOW - 200 * DAY };
  expect(shouldAskForReview(asked, READY, "1.2.0", NOW)).toBe(false);
  expect(shouldAskForReview(asked, READY, "1.3.0", NOW)).toBe(true);
  expect(shouldAskForReview({ ...asked, askedAt: NOW - 119 * DAY }, READY, "1.3.0", NOW)).toBe(false);
  expect(shouldAskForReview({ ...asked, askedAt: NOW - 120 * DAY }, READY, "1.3.0", NOW)).toBe(true);
});
