# paycheck-planner-262: bill due before the first paycheck lands on it (2026-12-03)

## What changed
- `getDueDayPaycheckDate` (`src/utils/payDates.ts`): in the income source's first month (first pay
  date after the 1st), a bill whose due day comes before the first paycheck now lands on no
  paycheck that month. Before, the "month's first paycheck when none is on or before" fallback put
  it on the first paycheck as a normal bill. Every later month keeps the fallback unchanged (a due
  day of the 3rd with paychecks on the 9th and 23rd still lands on the 9th).
- Reproduced on main first: bi-weekly from Sat 2026-12-26, due day 18 → bill on Dec 26.
- Choice: **omit**, not "mark late". The app has no overdue/late marker anywhere (no string, no
  style), so marking would mean inventing one. That month's bill was due before the budget starts,
  and it stays under Available on the pay date screen, so a user who has not paid it can still add
  it with "+".

## Verified
- `src/utils/paycheckBills.test.ts`: first-month omission, the next months (Jan 9 has it, Jan 23
  not, Feb 6 has it), due day on/after the first pay date (26, 31) unchanged, later-month fallback
  unchanged. `bun test` 56 pass, `bunx tsc --noEmit`, `bun run lint` clean.
- Runner 1 (dev build): the report's steps. Dec 26 card shows "No bills yet · tap to assign";
  Jan 9 shows Phone bill "Due the 18th", $1,920 left; Jan 23 empty. Dark and light mode. Dec 26
  pay date screen: "This paycheck 0", Phone bill under Available.

## Follow-ups
- Not checked on Android (same pure-JS logic, nothing platform-specific).
