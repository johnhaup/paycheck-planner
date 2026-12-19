# paycheck-planner-423: a pay-day change moves bills, paid marks and pay amounts with it

## What changed and why
- Assignments and `PaycheckOverride`s are keyed by pay date + source. `updateIncomeSource` changed the
  schedule and left them on dates that no longer existed: one-time bills, paid marks, edited amounts
  and per-paycheck pay amounts dropped off every paycheck and every total without a word.
- `src/utils/payScheduleChange.ts` (`moveToNewSchedule`, pure) runs in `updateIncomeSource`. A row is
  stranded when it belongs to the source, its date was an old paycheck and is not a new one; nothing
  else is touched, so a name/amount save returns the same arrays (no "did the schedule change" check).
- Targets (never before the new `firstPayDate`; monthly/semi-monthly would invent earlier dates):
  - one-time bill: the last new paycheck in the 31 days up to the old date, else the next one; it
    always moves and its `dueDate` follows.
  - recurring bill rows (incl. skip markers) and overrides: the nearest new paycheck within 15 days,
    a tie goes to the earlier; none → row stays as it was (old history before a later start).
    A row of a bill linked to the source only goes to paychecks the bill still lands on.
- Collisions: one row per bill per paycheck and one override per paycheck. Rows already in place win;
  a moved bill replaces a skip marker. Moved rows keep id, paid, amount (sync sees an update).
- No UI, strings or flows changed.

## Verified
- `src/store.test.ts` (new, first store test): first pay date a day earlier, weekly→bi-weekly,
  collisions, skip marker, later first pay date, other source untouched, rename moves nothing.
- Runner 1, dev build, scratch Maestro flow of the issue's steps (2026-12-18): after Dec 18→17 Car
  repair sits on Dec 24, "1 of 1 paid", December "$2,400.00 in · $420.00 assigned", Expenses "Due
  Dec 24". Then Weekly→Bi-weekly: Car repair on Dec 17, still paid, "$1,600.00 in · $420.00 assigned".
- typecheck, lint, test pass.

## Pitfall
- The store's test needs `expo-crypto` mocked besides the i18n and locale store mocks.
