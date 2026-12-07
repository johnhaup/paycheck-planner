# 320: catalog seed taps the payday-reminder switch by id

## What changed
- `AppToggle` and `SettingsToggleRow` take an optional `testID`; Settings gives the payday reminder
  switch `payday-reminder-switch`.
- `.maestro/catalog-seed.yaml` taps `id: "payday-reminder-switch"` instead of `point: 85%, 79%`
  (the Settings reorder #302/#303 moved the row to ~34% down, so the point hit Appearance). Comment updated.
- The seed also runs `steps/rating-sheet.yaml` after marking the Vacation set-aside: the store's rating
  sheet opened over "Add one-time expense" there (it did on the 8:01 run).
- Other `.maestro/catalog/4x-settings*.yaml` steps: only `swipe` scrolls, no point taps; unaffected.

## Verified
- tsc and lint clean. On Runner 1 (dev build, Metro 8082) the seed now passes Pro purchase, the
  reminder switch tap, the permission prompt and `Remind me`.
- NOT green end to end: the seed then fails at the second `This paycheck` assertion (line ~208,
  Brightline row tapped `below: "Mark (Rent|Phone) unpaid"`). The tap lands on the Mar month pill
  (Mar pill selected in the failure screenshot), the #257/#274 pinned-pills problem. It passed once
  and failed on four later runs, so it is a flake or timing issue, not caused by this change.
- The catalog flows (`scripts/catalog.sh` without `--seed`) were not run.

## Follow-ups
- Make the seed's Brightline step robust (anchor on something other than the pinned-pill rows).
