# paycheck-planner-421: editing a semi-monthly source keeps its first pay date

## What changed and why
- `app/income-form.tsx` saved `firstPayDate: today` for every semi-monthly save (the form has no date
  field for it), so an edit restarted the source today: after the 15th the month's earlier paycheck
  vanished with its bills, paid marks and share of the totals; Pro lost the source's whole history.
- The save data now comes from `incomeSourceData` (`src/utils/incomeSourceData.ts`, pure): semi-monthly
  keeps `existing.firstPayDate`, a new source starts today, other frequencies save the picked date.
  Switching another frequency to semi-monthly keeps the previous first pay date (never later).
- Not done: an already-reset source is not repaired; its old start is not stored anywhere.

## Verified
- `src/utils/incomeSourceData.test.ts`: new source → today; rename and raise keep the date; switch to
  semi-monthly keeps the old one; other frequencies save the picked date; after a rename
  `buildMonthGroups` still has Dec 15 with its paid Phone, income 4300.
- `.maestro/qa/paychecks.yaml`: the Income round trip now renames Mesa Health to "Mesa Health Inc" and
  asserts the hero's "… in · … assigned" text copied at the start. Full flow passes on Runner 1 (dev
  build, 2026-12-18). With the fix reverted the step fails: "$4,130.00 in", 2 December paychecks.
- Scratch run on sample data: rename → 3 paychecks, $6,280.00 in; pay 2150 → 2300 → $6,580.00 in,
  Dec 15 still listed.

## Pitfall
- The new Maestro step only catches the bug after the 15th of a month (sample Mesa starts on the 15th);
  before that every Mesa paycheck is in the future and the check passes either way.
