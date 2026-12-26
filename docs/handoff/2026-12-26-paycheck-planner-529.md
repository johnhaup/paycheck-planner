# #529 Yearly bill doubled or missing when the 1st is paid the Friday before

## What changed and why
- `Paycheck` (`src/utils/payDates.ts`) has a new `month`: the first day of the month the paycheck is
  *scheduled* in. For a semi-monthly source with Adjust to workday, 1 May 2027 (Sat) is paid Fri Apr 30:
  `date` is in April, `month` is May. For every other paycheck `month` is the month of `date`.
- `isExpenseLinkedToPaycheck` tests the repeat month with `paycheck.month`, not `paycheck.date`. The slot
  (`ordinal`) already followed the scheduled day, so month and slot now agree: "1st in May" lands on
  Apr 30 and "1st in April" only on Apr 1. Monthly, Every 3 months, Every 6 months and Yearly all go
  through this one test.

## Decision: `getDueDayPaycheckDate` follows (changed)
A due-day bill now picks among the paychecks scheduled in its month, comparing full dates. May 2027's
paychecks are Apr 30 and May 14, so a bill due the 5th lands on Apr 30 (before: May 14, after it was
due). The cost: April's own bill due the 30th stays on Apr 15, not on the Apr 30 paycheck, because that
one is May's. Every paycheck belongs to one month, so no due-day bill can land twice or not at all.
Sources without a shift across a month boundary are unchanged.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (264 pass). New tests in `payDates.test.ts`: a
  1-and-15 adjusted source walked over 2027 and 2028 for monthly, quarterly, semiannual and yearly bills
  on the 1st slot with first month April, May and August (each lands once per repeat month, on the
  Friday on or before the 1st); the ticket's two bills through `buildMonthGroups`; the due-day cases;
  unadjusted, weekly, bi-weekly and monthly sources keep `month` equal to the date's month.
- Simulator (Runner 1, iOS 27, dev build, Dark, mock-store Pro), the ticket's steps from a fresh install:
  April 2027 shows Taxprep $240 on Apr 1, nothing on Apr 15, Registration $180 on Apr 30; May 14 has no
  bills. Light mode not looked at: nothing drawn changed.

## Follow-ups
- Filed as #531: with Adjust to workday, pay days such as 1 and 28/30/31 give two paychecks on one
  date across a month boundary (Sat Feb 28 2026 and Sun Mar 1 2026 both move to Fri Feb 27). The
  same-date guard in `generatePaychecks` only looks inside one month. Not caused by this change.
- `formatDueDay(dueDay, payDate)` and `buildPaycheckItem` clamp a due day (31 → last day) by the pay
  date's month, not the scheduled month. Only differs for a shifted paycheck carrying a bill due on the
  29th to 31st, which the 1-and-15 default cannot produce.

## Lesson
A paycheck's calendar month and the month it stands for can differ. Anything that goes "by month"
(repeat months, slots, due days) must read `paycheck.month`; `paycheck.date` is only for when it is paid.
