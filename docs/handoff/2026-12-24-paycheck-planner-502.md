# paycheck-planner-502: amounts finer than the currency's minor unit are refused

## What changed and why
- `parseAmount(text, decimals)` (`src/utils/parseAmount.ts`) now returns NaN when the typed amount has more
  significant decimals than the currency has (45.555 in USD, 100.5 in JPY). Trailing zeros are fine (45.560).
  Saved as typed, 45.555 showed as $45.56 in every row while totals added 45.555, so "assigned" and
  "Left over" were a cent off the rows.
- `currencyDecimals()` in `src/utils/money.ts` reads the minor unit from the same `Intl.NumberFormat` the
  app displays with (`resolvedOptions().maximumFractionDigits`). All six callers pass it: expense form
  (amount and savings goal), income form, bill amount sheet, pay amount sheet, one-time expense form.
- Decision: refuse, not round. A slipped digit could have meant .55 or .56, the issue's own criteria want
  0.005 refused (half-up rounding would save $0.01), and the display rounds half-even (12.345 showed as
  $12.34), so any rounding would surprise someone. Each field already had a refusal message
  ("Enter a valid amount." / "…pay amount." / "…goal amount."), so no new strings.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (222 pass; new cases for 2, 0 and 3 decimals).
- Runner 1 (iOS 27.0, dev build on Metro), fresh install, scratch Maestro flows plus screenshots:
  income 2150.755, bill 45.555, bill 0.005, bill sheet 5.555, pay sheet 2000.005, one-time 12.345 and
  set-aside goal 1000.555 are each refused with the text still in the field; corrected values save.
  Rent 1200 + Phone 45.56 + Internet 60.56 on a 2150.75 paycheck: "$1,306.12 assigned", Left over $844.63.
  JPY (Light): 100.5 refused, 100 saved as ¥100. Dark and Light both looked at.

## Not done
- Amounts already saved with extra decimals are not migrated: they keep showing rounded with totals a cent
  off until edited, and opening one in a form now refuses it until the extra digit is removed.
- Changing currency (USD to JPY) leaves cents in the stored amounts (45.56 shows as ¥46). Existing behaviour.
- Android not run (shared JS only).

## Lessons
- Toasts are hidden from accessibility (#491), so Maestro cannot assert a toast's text: screenshot right
  after the tap instead. Field errors in the two forms are in the tree.
- In a scratch flow, `tapOn` straight after `inputText` on the number pad sometimes typed a "0" instead of
  pressing the button; `waitForAnimationToEnd` before the tap fixed it.
- Amount sheets select all on focus: typing replaces the prefilled value.
- Wait for the form to leave (`notVisible: "HOW OFTEN"`) before the next "Add expense" tap, or the closing
  form's button takes it and saves the bill twice (filed as #504). Also filed #505 (refused field that
  already has focus is not scrolled into view).
