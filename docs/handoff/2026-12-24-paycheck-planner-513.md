# Savings goal loses saved money when the linked income changes frequency or is deleted (#513)

## What was wrong
Goal progress ("$X of $Y saved") is the sum of a set-aside's paid assignment rows (`savedSoFar`,
`src/utils/expenseSections.ts`). `moveToNewSchedule` dropped a stranded paid mark when its nearest new
paycheck already held one, and `deleteIncomeSource` removed every row of the source.

## Change
- `isSavedMark` (`src/utils/payScheduleChange.ts`): a recurring set-aside's paid, not skipped row.
- `moveToNewSchedule`: on a collision a saved mark is no longer dropped; it stays on its old date.
- `deleteIncomeSource` (`src/store.ts`): keeps saved marks (their `employerId` still names the deleted
  source). Bills' rows and a set-aside's unpaid and skipped rows go as before.
- `savedSoFar` is exported for the tests. No schema, UI or string change, and no warning sheet:
  nothing is lost any more.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (229 pass; three new tests in `src/store.test.ts`).
- Runner 1, iOS 27.0, dev build on Metro with `-proStoreMock`, scratch Maestro flows, the issue's steps:
  Gig $300 weekly, Pro, Tax fund 50 / goal 600, marked Dec 24, Dec 31, Jan 7 → "$150.00 of $600.00 saved".
  - Gig → Bi-weekly: still $150.00; Paychecks shows Dec 24 and Jan 7 as set aside.
  - Swipe Gig → Delete → Undo: Gig back, $150.00. Delete again, toast gone: row reads
    "Assign per paycheck", $150.00 saved. Kill and relaunch: $150.00. Checked dark and light.
- Not run on Android: store and pure logic only, nothing platform-specific.

## Pitfalls
- By design a paid set-aside row can now sit on a date or a source that has no paycheck. Paycheck
  readers match by pay date plus source id, so such a row shows on no paycheck; only `savedSoFar`
  counts it. Do not "clean up" assignments whose source or pay date is gone. `deleteExpense` still
  removes them with their set-aside.
- Not covered: bills and one-time rows keep the old behaviour (a duplicate bill mark is dropped on purpose).
- `app/expense-form.tsx` preselects an expense's first assignment for the one-time paycheck picker; a
  set-aside switched to one-time could preselect a kept row with no paycheck. Left alone here.
- Scratch flows: iOS's rating prompt comes up after the first and third mark; tap "Not Now" (optional).
- 2026-12-24: merged `main` in (512, 514). Conflicts in `src/store.ts` and `src/store.test.ts` were imports and adjacent new tests only; both sides kept.
