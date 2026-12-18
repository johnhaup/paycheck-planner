# paycheck-planner-407: Paychecks tour keeps its step through a Duo fold

## Cause (package, with an app trigger)
- On a fold, native layout runs once at the new window size with the app's old JS styles. Closing from two columns,
  the list keeps `columns.pastMiddle` padding (about 490 pt in a 466 pt window), so `paychecksAmount` and
  `paychecksCard` lay out 0 pt wide for about 0.6 s (dev build) until the screen re-renders.
- app-kit's TourOverlay re-runs its locate effect for the new `frame` in that window. `nextIndex(steps, wanted,
  isAvailable)` reads the cached 0 widths and shows step 3 without moving `wanted`. Steps 4 and 5 are rects, always
  available, so they kept their step. Settings has no column padding, so its targets never hit 0.
- Not `tourSteps`/`tourOn`: logged `steps` were the same 5 on every run, and `wanted` stayed 0.
- Filed johnhaup/app-kit#5: a frame change should re-locate the shown step and wait for a momentarily
  unmeasurable target instead of skipping it.

## What changed
- `app/(tabs)/(paychecks)/index.tsx`: the Tour is `enabled` only when the window has held one size for 500 ms
  (`TOUR_RESIZE_PAUSE_MS`). A fold unmounts the overlay. The provider keeps `reached`, and the remounted overlay
  measures the same step on the settled layout, so the light also fits the new columns (before, the first pass
  after unfolding lit a stale 827 pt-wide amount). Remove this once app-kit#5 ships and is pinned.

## Verified
- iPhone Duo (iOS 27.1, created and deleted, duoctl v0.2.1), clean package: open, then close, on every Paychecks step
  1 to 5. The step count read with `duoctl elements` stayed the same each time. Step 2 also held through side →
  upright ("2 of 4", no tab bar step there) → side → folded. Before the fix, closing on step 1 or 2 showed "3 of 5".
- Settings tour, steps 1 to 4: open/close keeps the step.
- Runner 1 (iPhone 17 Pro, iOS 27.0): `smoke.yaml` passes, which walks both tours 1 to 5 by taps. A scratch flow
  walked the Paychecks tour in light mode; screenshots of steps 1 and 5 show the same cutouts and cards as before.
- tsc, lint, `bun test` (132) pass.

## Pitfalls
- RN `console.log` from the dev build reaches neither `log stream` nor the runner's Metro log. To trace timing, patch
  `node_modules/@johnhaup/app-kit/build/tour/*.js` (the package exports `build/`, not `src/`) to `fetch` a local
  `python3 http.server` on 127.0.0.1, then restore the files.
- Maestro `clearState` reinstalls the app on Runner 1: get its container path again before copying it to a Duo.
