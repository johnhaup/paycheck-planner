# #512 Moving a bill to a paycheck that already has it dropped the amount (2026-12-24)

## What changed and why
- A paycheck holds one occurrence of a bill. `moveExpense` wrote the moved row as the target's only
  row for that bill, replacing the target's own linked occurrence (or its paid/custom row), so the
  amount left every total.
- `paycheckHasBill(budget, expenseId, ref)` in `src/utils/paycheckBills.ts`: assigned or linked,
  a skip marker does not count.
- `moveExpense` (`src/store.ts`) returns the state unchanged when the target already has the bill.
- Move a bill (`app/move-bill.tsx`) no longer lists such paychecks and says why under the chips:
  `moveBillSheet.alreadyHasBill` ("Paychecks that already have "Savings" are not listed.",
  testID `moveBill-alreadyHasBill`), in all 45 locales. The target is derived from the selected
  bill (no effect), so switching the bill chip re-picks a valid target.
- `PaycheckPicker` / `getUpcomingPaycheckChoices`: `exclude` is now a predicate. The filter runs
  before the cut to 8, so hidden paychecks are replaced by later ones.
- Decision: refuse rather than merge. One $500 row would falsify a paid mark, two rows of one bill
  do not exist in the model.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (230 pass). New tests in `src/store.test.ts`
  (total kept, paid/custom row kept, move to another source and back) and `paycheckBills.test.ts`.
- Simulator (Runner 1, iOS 27, dev build, sample data, 2026-12-24): Savings on Dec 25 offers only
  Mesa Health paychecks plus the reason; Car Registration brings Brightline back and drops the line.
  Savings to Dec 30 Mesa: $883.00 -> $1,133.00 and $387.15 -> $137.15; Undo restores both, and so
  does moving it back onto Dec 25. Savings paid on Jan 8 stays "1 of 2 paid", $1,510.00, never
  offered. Dark, Light, largest accessibility size, Arabic, and one income only
  ("No other upcoming paychecks." + reason, Move disabled).

## Follow-ups and pitfalls
- With one income source an every-paycheck bill has no move target at all. Intended.
- A bill moved away and back is an explicit row and sorts differently on the card than the linked
  one did (already so before this change).
- Maestro: tapping the "Move <bill>" accessibility element on a closed row hits the Pro amount
  control (paywall). Swipe the row by coordinates first, then tap the action. The Undo toast lasts
  4 s: tap Undo as the very next step after Move.
- Translations are machine-written; the noun follows each locale's `moveBillSheet.noPaychecks`.
