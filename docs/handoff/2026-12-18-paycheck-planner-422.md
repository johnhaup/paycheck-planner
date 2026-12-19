# paycheck-planner-422: monthly income with a future first pay date

## What changed
- `generatePaychecks` (`src/utils/payDates.ts`), monthly branch: the walk starts at the later of
  `from` and the first pay date, so a monthly source never yields a paycheck before its first one.
  Every caller gets it: Paychecks (`buildMonthGroups`, hero, chart, month totals), Income's
  "Next payday", the payday reminders (built from `buildMonthGroups`), the expense form's paycheck
  picker.
- Semi-monthly left alone on purpose: the income form saves today as its `firstPayDate` on every
  save (`app/income-form.tsx`), so it is not a real first pay date; clamping to it would hide past
  paychecks (detail screen via `getPaycheck`) before the last edit. Weekly/bi-weekly already count
  forward from the anchor.
- `getStart`'s `isAfter(start, now) ? now : start` clamp in `paycheckMonths.ts` stays; it is
  harmless now for monthly.

## Verified
- `src/utils/payDates.test.ts` (new): monthly 2027-01-25 from 2026-12-18 → first paycheck
  2027-01-25 (`getPaychecks`, `getPaychecksThrough`, nothing through Dec 31); first pay date today
  or in the past unchanged (incl. the 31st clamp); `buildMonthGroups` starts in January with
  monthsBack undefined, 0 and 6. Two of three fail without the fix.
- Simulator Runner 1 (dev build, scratch Maestro of the issue's steps): Paychecks hero
  "January 2027 · left over $3,200.00", chart Jan/Feb, no December; Income "Next payday Jan 25".
  Dark and light.
- typecheck, lint, test pass.

## Follow-ups
- If semi-monthly ever gets a real first pay date in the form, apply the same clamp there.
