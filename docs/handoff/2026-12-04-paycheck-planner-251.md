# paycheck-planner-251: one-time expense form under the tab bar

## What changed
- `PayDateDetail`'s FlatList gets `contentInsetAdjustmentBehavior="automatic"` (like the other tab-bar screens),
  so the list's end is inset by the floating tab bar: the one-time form's Cancel and Add end above it
  with the keyboard down, and with it up Add's accessibility frame follows where it is drawn.
- `.maestro/catalog-seed.yaml` taps Add by label (`- tapOn: "Add"`) instead of `point: 71%, 61%`.

## Verified (Runner 1, iOS 27.0, dark, Debug on Metro)
- Pay date (Mesa Health, Dec 30) > Add one-time expense: with the keyboard down, Cancel and Add sit clear
  above the tab bar; with the number pad up the form is above it.
- Seed run with the by-label tap passed ("Remove Car repair" appeared); a scratch flow tapped Add by label
  with the number pad up and the expense was added (no Expenses tab).
- tsc and lint clean.

## Not done
- `./scripts/catalog.sh 12-pay-date-one-time` failed on this run at `scrollUntilVisible` for the Mesa Health
  card (the card is on screen, the step does not find it; tried speed and visibilityPercentage). Not caused
  by this change (Paychecks list untouched); the shot was not re-taken.
