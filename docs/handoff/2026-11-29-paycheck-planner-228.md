# paycheck-planner-228: Settings uncovers the erased (or restored) budget, not the old one

## What changed and why
- The cause was `useFocusedStore` (HAU-699, narrowed by HAU-903), not `useValueAfterCounts`: it held Paychecks'
  store data whenever the screen was unfocused and not on a hidden tab, which includes sitting under the root
  Settings modal. Erase all data, Restore and Undo under Settings were held until Settings closed and focus came
  back (~0.5 s on the dev build), then Welcome landed on top of the old rows.
- `src/hooks/useFocusedStore.ts`: the hold now applies only while a screen is pushed over Paychecks in its own
  stack (`isUnderPushedScreen`: the stack's top route is not this screen's route, from `useRoute()`). The pay date
  screen, and any sheet opened over it, still hold (HAU-699). Under a root modal or sheet opened straight from
  Paychecks, changes go through as on a hidden tab; `useValueAfterCounts` then lets them in once no count runs
  (next frame under Settings), and the list re-renders while Settings still covers it.

## Verified (Runner 1, iOS 27, dev build on Metro, free tier)
- Erase, Dark, `simctl io recordVideo` read at 20 fps: Welcome is in place behind Settings in every frame of the
  slide-down; no frame shows $387.15, the chart or a paycheck card after Delete; no Welcome + old rows frame.
- Undo from the "All data erased" toast → Close: the sample budget ($387.15, Mesa Health card) is behind the
  sheet as it slides; no Welcome frame.
- Restore from backup (hand-written backup in the simulator's On My iPhone, "Harbor Tools" $3,000 monthly) over
  the sample budget → Replace → Close: $1,800.00 and the Harbor Tools cards behind the sheet from its first moving
  frame.
- Light: Undo result and Welcome after erase by screenshot.
- `.maestro/qa/settings.yaml`, `paychecks.yaml` pass; `bunx tsc --noEmit`, `bun run lint` clean.

## Notes / pitfalls
- A change made in a sheet opened directly over Paychecks (amount, move bill) now re-renders Paychecks under the
  sheet after its counts instead of on focus. Those sheets write on Save as they close, so nothing counts in front.
- Restore needs a file in the picker: write JSON into the simulator's AppGroup whose metadata identifier is
  `group.com.apple.FileProvider.LocalStorage` (`File Provider Storage/`), then Browse → On My iPhone; Maestro's
  text tap on the file missed, a point tap worked.
- Not run on Android (Mac job); plain JS, same navigator state shape.
