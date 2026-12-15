# paycheck-planner-354: Pay date, Recent one-time expenses

## What changed
- `src/utils/recentOneTimeExpenses.ts` (pure, tests in `.test.ts`): `getRecentOneTimeExpenses(expenses,
  assignments, sourceId, payDate)` returns every one-time expense used before, one per payee (trimmed,
  case-insensitive), with the expense and amount of its most recent use (the assignment's amount, else
  the expense's). Used date = the assignment's pay date, else `dueDate`. Payees used on this source come
  first, then the rest, each newest first (same date: the one added later). Payees already on this
  paycheck (explicit, non-skipped assignments) are left out. Nothing new is stored.
- `PayDateDetail`: a **Recent** section between This paycheck and Available, first 5 entries, hidden
  when empty, free. Rows are `PayDateExpenseRow` in its unassigned state. The add button creates a new
  one-time expense (payee, amount, and link / kind / icon when the old one had them) with
  `dueDate: payDate` and assigns it, like `OneTimeExpenseForm.handleAdd`. A recent row's link only
  opens the link: auto mark paid would have assigned the old expense to this paycheck.
- `payDate.recent` in all 45 locales.
- `.maestro/qa/paychecks.yaml`: adds "Haircut" 30 on the Brightline pay date, then on a Mesa Health
  pay date taps "Add Haircut" and checks it moves under This paycheck and leaves Recent.

## Verified (Runner 1, dev build on Metro)
- `paychecks.yaml` passes end to end. Scratch flow screenshots: same-source next paycheck (Brightline
  Jan 1: Haircut, Car Registration, then Mesa's Pharmacy), the other source (Mesa Jan 15: Pharmacy
  first), one tap moves Haircut into This paycheck, empty state (no section), dark, light, XXXL
  (stacked rows), Arabic (mirrored).
- `bunx tsc --noEmit`, `bun run lint`, `bun test` clean.

## Not verified
- The flow on a Release build (the gate runs it); Android layout.

## Pitfalls
- The row's amount text sits inside the "Change <payee> amount" accessibility label, so Maestro cannot
  assert "$30.00" on an unassigned row.
- A card tapped by `scrollUntilVisible ... centerElement` near the top of the Paychecks list can sit
  under the pinned month pills; the tap then opens the paywall (a locked month).
