# paycheck-planner-276: catalog shots wait for the launch overlay to go (2026-12-04)

## What changed and why
- `src/components/LaunchAnimation.tsx`: the cover has `testID="launch-overlay"`. The
  `accessibilityElementsHidden` / `no-hide-descendants` pair moved from the cover to the stub inside
  it: on the cover it also removed the cover's own id from the tree, so Maestro could not see it.
  The cover is not an accessibility element (no label, not `accessible`), so VoiceOver still skips it.
  The animation itself is unchanged.
- `.maestro/steps/catalog-open.yaml` and the first shot of `.maestro/catalog-seed.yaml` (00-welcome)
  wait for `notVisible: id: launch-overlay` before `waitForAnimationToEnd`. The screen's text is in
  the tree under the cover, so waiting on it alone let a shot land on the dark pay stub; it depended
  on how long the app took to load (the first run of this ticket happened to come out clean).

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build on Metro 8082, Dark)
- Scratch flow: `assertVisible id: launch-overlay` right after `launchApp` passed with the stub on
  screen; `notVisible` then passed and the next shot was Paychecks.
- `CATALOG_SIMULATOR="Runner 1" METRO_URL=http://127.0.0.1:8082 ./scripts/catalog.sh --seed --out
  /tmp/c276/after`: 41 shots (33 passing flows + the seed's 8), every one read: none shows the overlay,
  00-welcome and 01-paychecks show their screens. 33 of 35 flows pass; 04-paychecks-month-ahead and
  16-move-bill fail after catalog-open in their own steps, the same with main's catalog-open
  (filed separately).
- Cold launch recorded: stub holds while the bundle loads, amounts go green, fade to Paychecks.
- `.maestro/qa/smoke.yaml` passes.
- tsc and lint clean.

## Follow-ups
- 04-paychecks-month-ahead ("Go to this month" never shows after the chart tap) and 16-move-bill
  ("Move a bill" not found on the Dec 4 Brightline paycheck) fail on main too: paycheck-planner-281.
- A full catalog run takes over 10 minutes: start it with a long background timeout, and it copies
  shots only at the end, so a killed run leaves none.

## Pitfall
- `accessibilityElementsHidden` on a view hides its own `testID` from Maestro as well; put it on a
  child when the parent needs to be found.
