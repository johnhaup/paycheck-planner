# paycheck-planner-530: a thousands separator in a typed amount is read as one

## What changed and why
- `parseAmount(text, decimals, decimal)` (`src/utils/parseAmount.ts`) takes the locale's decimal separator
  ("." or ","). The other of the two groups thousands there: `1,850` is 1850 in English, `1.850` is 1850 in
  German. Before, a lone comma was always the decimal separator and the spare zero was dropped, so `1,850`
  saved as 1.85 with no message.
- Rules, in order: with both separators, the last one is the decimal separator in any locale and the whole
  part must be grouped properly (`1,234.50`, `1.234,50`); a lone non-decimal separator that groups properly
  (3s, or India's 12,34,567, no leading zero) is thousands; a lone non-decimal separator that cannot be
  thousands is a decimal (`84,99` in English, `84.99` in German) only when its digits fit the currency
  (`0,850` and `1,8500` in English are refused); everything else is refused as before.
- `amountDecimal()` and `amountText()` in `src/utils/money.ts`. The edit forms and amount sheets used to
  prefill `String(amount)` ("1234.5", always a point). They now prefill with the locale's separator
  ("1234,5" in German), which is what the number pad types. Needed, not cosmetic: with the new rule a
  prefilled "1.855" (KWD/TND, three decimals) in a decimal-comma locale would have re-saved as 1855.
- All six callers pass the separator: expense form (amount, goal), income form, bill amount sheet, pay
  amount sheet, one-time expense form. No new strings: each already had its invalid-amount message.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (265 pass; `parseAmount.test.ts` has `1,850`, `1,200`,
  `1,000`, `12,345`, the decimal-comma mirrors and the refused shapes).
- Runner 1 (iOS 27.0, dev build on Metro), fresh installs, scratch Maestro flows, screenshots read:
  English/USD Dark: income `1,850` -> $1,850.00 on Paychecks; expense `1,200` -> "$1,200.00 a month across
  1 bill"; income `1,234.50` -> $1,234.50; pay amount sheet `2,500` -> $2,500.00; one-time `1,200` ->
  $1,200.00; bill amount sheet `1,000` -> $1,000.00; income `0,850` refused under the field; bill sheet
  `1,85,0` refused with the toast.
  German/EUR (`-AppleLanguages (de) -AppleLocale de_DE`): income prefill "1234,5", `84,99` -> 84,99 €;
  expense `1.850` -> 1.850,00 €; Light: prefill "84,99", `0.850` refused under the field, `1.234,50` ->
  1.234,50 €.
- Android not run (shared JS only, no Android-specific behaviour).

## Not done / follow-ups
- Amounts pasted with a space, a narrow no-break space or an apostrophe as the group separator ("1 850,50"
  fr, "1’850.50" de-CH) are still refused, as before. Refused, not misread.
- The amount placeholder reads "z. B. 150.00" in German (a point); copy, not touched here.

## Lessons
- `inputText` in Maestro types a comma into the US decimal pad, so a pasted amount needs no pasteboard step.
- A scratch flow's `inputText` after a refused save goes to the refused field only when that field got the
  focus; tap the placeholder first when the first field was never focused.
