# paycheck-planner-531: two paychecks on one date across a month boundary

## What changed
- `src/utils/payDates.ts` `generatePaychecks` (semi-monthly): a month's dates are now worked out by
  `monthDates(month, nextFirst)`. When the month's last date does not come before the next month's
  first (Sat the 28th/30th/31st and Sun the 1st both shifted to one Friday), the last moves to the
  day before it (shifted to Friday again with "Adjust to workday"), and the existing in-month guard
  then runs as before. Slot (`ordinal`) and `month` are unchanged: the moved paycheck is still its
  own month's last one.
- One month of lookahead is enough: the next month's first date only moves for a collision inside
  that month, which needs both pay days at the same end of the month, and then the month's last day
  is nowhere near the following month's first. The test below would catch it if that stopped holding.

## Verified
- `bun run test`, `typecheck`, `lint` pass. With the fix reverted, both new/extended tests fail.
- `src/utils/payDates.test.ts`: 1/28 with workday shift gives 2026-02-26 (Feb, 2nd slot) and
  2026-02-27 (Mar, 1st slot); "no semi-monthly source ever has two paychecks on one date" now also
  runs 1/28, 1/30, 1/31, 2/31, 1/2 (workday) and 1/31 (plain) through 2031.
- Runner 1 (dev build, mock-store Pro for the 12-month view): source "Retainer", pay days 1 and 31,
  Adjust to workday. April 2027 lists Apr 1, Thu Apr 29 and Fri Apr 30 (Sat May 1 shifted), three
  separate cards, in Dark and Light. Before the fix both would have been Apr 30.

## Not done
- No Maestro step: the nearest colliding month is outside what a flow can pin to a date.
- Android not run: pure date logic, nothing platform-specific.

## Pitfall
- To see a collision in the app you need a month whose last day is a Saturday (or a Sat/Sun pair
  around the 1st); from Dec 2026 the first is Apr 30/May 1 2027, so it needs Pro's 12-month view
  (`-proStoreMock`, Settings > Paycheck Planner Pro > Buy).
- A paycheck shifted into the previous month is listed under the month of its date: April 2027
  shows three paychecks and May one. That is how the list already grouped them before this change.
