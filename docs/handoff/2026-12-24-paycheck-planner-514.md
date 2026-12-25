# paycheck-planner-514: semi-monthly pay days that land on one date

## What changed
- `app/income-form.tsx`: a semi-monthly save with two equal pay days is refused on the second day
  with `income.form.payDaysDistinct` ("Pay days must be two different days."), in all 45 locales.
  Same refusal path as the range message (outline, focus, message under the row, clears on edit).
- `src/utils/payDates.ts` `generatePaychecks`: a month's two dates are worked out first; when the
  first does not come before the second (30 and 31 in a short month, a Saturday and its Sunday both
  shifted to Friday, or a source saved with equal days before this fix) the first moves to the day
  before the second (shifted to Friday again when "Adjust to workday" is on).

## Decision
- Two paychecks stay two paychecks, a day apart, rather than merging into one: the person is paid
  twice, so the month's income stays right and bills linked to the 1st or 2nd slot keep their slot.
  A paycheck is its source + date everywhere (assignments, overrides, React keys), so the dates
  must differ. Sources already saved as "15 and 15" now show the 14th and 15th; their bills stay
  on the 15th and count once.

## Verified
- `bun run test`, `typecheck`, `lint` pass. New tests in `src/utils/payDates.test.ts`: 30/31 in
  Feb 2027 (27th + 28th; with workday shift 25th + 26th), no repeated date or card key over five
  years for six sources, and a $500 one-time expense leaves $3,500 in a 2 x $2,000 month.
- Runner 1 (dev build): "15 and 15" refused in Dark, "31 and 31" on edit in Light
  (`514/refused-*.png`). 30 and 31 with Adjust to workday: Jan 2027 lists Jan 28 and Jan 29 (both
  were Jan 29 before); Laptop $500 added on Jan 29 shows on that card only and January reads
  $3.5k (`514/january-dark.png`, `514/month-light.png`).

## Not done
- February with 30/31 was not walked in the app (free tier shows two months); unit test only.
- No Maestro step added: the refusal is one branch next to the range refusal `income.yaml` covers.
- Translations are mine, modelled on each locale's `payDaysRange`; not reviewed by a speaker.

## Pitfall
- Scratch Maestro flows: with the number pad up, "Add income source" counts as visible under the
  keys and the tap types a digit. Swipe the form up first (as `expenses.yaml` does).
- `tapOn: "Adjust to workday"` hits the label, not the switch; tap the switch by point.
