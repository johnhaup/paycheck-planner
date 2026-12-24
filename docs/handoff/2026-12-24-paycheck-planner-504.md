# One save per form: a second tap on the save button no longer adds the entry twice (#504)

## What changed
- `app/expense-form.tsx`, `app/income-form.tsx`: `handleSave` keeps a `saved` ref. It is set once
  validation has passed, just before the store write, and a later call returns at the top. A refused
  save (empty payee, bad amount) does not set it, so the form can still be corrected and saved.
  The screen unmounts when the sheet closes, so the ref never needs resetting.
- Not changed: `OneTimeExpenseForm` clears and hides itself on add, so its second tap is refused as
  an empty payee; the amount sheets and Move bill write the same value twice, which is harmless.

## Verified (Runner 1, iOS 27.0, dev build on Metro, scratch Maestro flow, fresh install)
Flow: add "QA Payroll" 1500 weekly, then Expenses > "Internet" 60.56 linked to it, every paycheck;
both save buttons tapped twice.
- The bug did not reproduce by timing alone on this machine with the guard removed: `doubleTapOn`,
  `repeat: 2` at 0 / 300 / 350 ms all saved once, and a second separate `tapOn` landed on the
  Expenses screen's own "Add expense". The window is the time before the dismissal starts.
- So it was shown with a probe (reverted): `router.back()` delayed 600 ms, taps 300 ms apart.
  - Guard off: two QA Payroll sources, $13,000 a month ![](504/probe-no-guard-income.jpg), two
    Internet bills on the paycheck ![](504/probe-no-guard-bills.jpg).
  - Guard on, same probe: one source, $6,500 ![](504/probe-guard-income.jpg); one Internet row,
    "$262.43 a month across 1 bill" ![](504/probe-guard-expenses.jpg).
- Final code, no probe: one source and one bill, dark and light; the Expense form reopened on the
  bill in light mode and the Expenses empty state looked unchanged. A refused save (amount missing
  or too fine) still showed the field error and kept the form open; saving after a refusal was not
  run, the ref is only set after validation.
- `bun run typecheck`, `lint`, `test` pass (222 tests).

## Not verified
- Android, a physical device. No unit test: the guard is a ref inside a screen component and the
  repo has no screen-level test for either form.

## Pitfalls
- Maestro `tapOn` with `repeat`/`doubleTapOn` does not hit the closing sheet reliably; do not use it
  as a regression step for this. Delay the dismissal in a probe instead.
- In a scratch flow, `pressKey: Enter` does not move from the name to the amount field, and a tap on
  a chip hidden by the number pad types a digit: tap the amount placeholder, then a label
  (`(?i)icon`) to drop the keyboard.
