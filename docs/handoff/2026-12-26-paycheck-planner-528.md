# paycheck-planner-528: a settled monthly bill is not budgeted twice after its schedule changes

## What changed and why
- A by-month bill (monthly, every 3 or 6 months, yearly, or any bill with a due day) that already had
  a row in a month (paid, custom amount, or a skip marker because it was moved by hand) showed a
  second time in that month when its due day or Which paycheck was changed: `getLinkedBills` only
  hides a linked bill on the paycheck that has the row, and `updateExpense` never looked at rows.
- `src/utils/billScheduleChange.ts` (`getScheduleChangeSkips`, pure) runs in `updateExpense`. For each
  row of the bill that sits on a paycheck the old schedule picked, it finds the one paycheck the new
  schedule picks in the same month and, unless the bill already has a row there, writes a `skipped`
  marker on it. The kept row stays the month's only occurrence; months without rows follow the new
  schedule. Fixed at write time: a read-time "hide if the month has a row" would hide February's own
  rent when January's was moved into February.
- Only when both old and new schedule go by month. Every paycheck, every other paycheck and every
  2 weeks are untouched. An edit that leaves the schedule alone returns the same `assignments` array.
- No UI, string or DB change (skip rows already persist).

## Verified
- `src/store.test.ts`: the issue's case and the change back, Which paycheck 1st to Last, a bill moved
  by hand (weekly source), quarterly / semiannual / yearly, no rows written for an amount edit, no
  marker for an every-paycheck bill given a due day. typecheck, lint, test (268) pass.
- Runner 1, iOS 27, dev build on Metro, fresh install, scratch Maestro flows (2026-12-26): the issue's
  six steps: January shows Rent once (paid, Jan 9, "Due the 25th"), Jan 23 "$2,000.00 left", bar
  $2.8k; same after a relaunch and in Light. With Pro on the mock store: Feb 6 empty, Feb 20 Rent
  unpaid "Due the 25th". A monthly "Gym" on the 1st paycheck, paid Jan 9, changed to Last: January
  keeps it once on Jan 9, Feb 20 carries it.
- Not walked in the app: the moved-by-hand case (a bi-weekly source has two paychecks a month, so the
  new target is always the paycheck it was moved to; it needs a weekly source) and the every-3/6-months
  and yearly cases. All are covered by the unit tests.

## Accepted behaviour
- The kept row shows the new label ("Due the 25th" on Jan 9).
- The marker stays if the schedule is changed back; harmless (the kept row is on the old target).
- Removing the paid row afterwards leaves the month without the bill until it is added back from
  Available; no un-skip logic.

## Pitfall
- The system rating prompt ("Enjoying Paycheck Planner?") comes up after Mark all paid on a dev build
  and hides the tab bar from Maestro: tap "Not Now" (optional) before the next step.
