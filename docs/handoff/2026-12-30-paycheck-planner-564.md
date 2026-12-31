# #564 Set-aside that adjusts itself when a paycheck changes (2026-12-30)

## What changed and why
- `Expense.flex?: "shrink" | "absorb" | "remainder"` (set-asides only, unset = stays the same) and
  `ExpenseAssignment.amountStored`. Migration 3 adds `expenses.flex` and `assignments.amount_stored`
  (`SCHEMA_VERSION` 3); sync, backup and restore follow from `src/db/tables.ts`.
- `src/utils/paycheckAmounts.ts`: `getPaycheckAmounts(rows, expenses, pay, usualPay)` is the one place
  a paycheck's amounts are worked out. `buildPaycheckItem` (cards, chart, month totals, reminders,
  Move a bill) and `getPaycheckBills` (Pay date, amount sheet, store) both call it; `getPaycheckBills`
  now also returns `payAmount`, `amounts`, `total`, `remaining`. `getPayAmount` moved there (a
  `paycheckBills` → `paycheckMonths` import would be a cycle).
- Rules: only the first adjusting set-aside in bill-list order adjusts (picked by index in
  `expenses`, the two builders order rows differently); a typed amount wins; "Takes what's left"
  saves `amount: 0`, so Expenses totals count it as 0 with no change there.
- Marking set aside stores the shown amount (`amountStored: true`, `togglePaid` and `markPaid`);
  unmarking clears a stored amount and keeps a typed one. `updateExpense` snapshots paid rows when
  `flex` changes too. Moves carry `amountStored`.
- Totals and what is left are rounded to cents (`roundCents`): 1746.4 + 403.6 is a hair over 2150,
  which showed an exactly-zero paycheck as short.
- Form: chips "When the paycheck changes" under Name with a hint per choice; Amount is hidden for
  Takes what's left. Rows show "of $500.00" when the amount moved; Expenses shows the label instead
  of an amount. Amount sheet opens on the computed amount and Save pins what is typed. CSV gets a
  "When the paycheck changes" column (one row per bill, planned amount, empty for Takes what's left).
- 11 strings in 45 locales, a line in both 1.4.0 release notes files (50 locales): machine-written.
- Steps are in `pro.yaml` (set-asides are Pro; the other flows run free) and lower the pay, not raise a bill.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (313 pass).
- Runner 1, iOS 27, dev build, Pro on the mock store, budget seeded as the ticket's example (pay 2000,
  Rent 1100, Power 400, Savings 500): Power 430 gives 470 "of $500.00" and $0.00 left in all three
  modes; Power 380 gives 500 with $20 left (shrink) and 520 (absorb, takes what's left). Marked set
  aside at 520, Power to 430: stays 520, goal shows $520, unmark returns to 470. Dark, Light, XXXL.
  Database set back to version 2 (columns dropped) and relaunched: migrated, rows intact, Savings fixed.
- `pro.yaml` passes with the new steps (QA Cushion $100.01 "of $500.00", $0.00 left).

## Not verified, pitfalls
- CSV and backup/restore on the device (share sheet, document picker): unit tests and code only.
- Two devices syncing across schema versions 2 and 3 (as #518). Rows sync as JSON: no CloudKit deploy.
- Maestro: the one-time form's title tap can land on a number-pad key; `centerElement` times out at a list's end.
