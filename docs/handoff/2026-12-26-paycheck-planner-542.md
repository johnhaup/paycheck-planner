# Paid installments keep their price

When a recurring amount changes, updateExpense records the previous amount on
paid, unskipped assignments still inheriting the base. Explicit amounts survive.
Schedule skips and price changes share one store update and SQLite transaction.
Past edits that already lost a price cannot be reconstructed.

- Reproduced the wrong December amount in the new store test before the fix.
  Typecheck, lint and 282 tests passed, including separate due dates on one
  paycheck, repeat edits, custom amounts and a SQLite save/load round trip.
- Runner 1, iOS 27 Debug on Metro, scratch Maestro from fresh state. Dark
  screenshots before and after editing Winter power in Expenses showed Dec 26
  paid at $675.25, 1 of 1, $49.75 short. January showed unpaid $575.25 rows.
- Stopped and relaunched in Light. December was unchanged. All five January
  paychecks had $50.25 left. Chart displayed $251 rounded, unit test $251.25.
  Expenses showed $575.25 every paycheck in both themes. Inspected both empty
  screens in both themes and the income form's rejected blank amount.
- Released simulator. Shared store only, no Android-specific checks pending.
