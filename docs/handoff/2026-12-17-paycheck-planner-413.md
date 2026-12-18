# paycheck-planner-413: pin app-kit v0.4.4, drop the tour fold workaround

## What changed
- `package.json` / `bun.lock`: `@johnhaup/app-kit` `v0.4.3` → `v0.4.4` (a40ccc1). app-kit#5 changed `TourOverlay`:
  when the frame changes, it lights the shown step again and retries a 0-sized target for up to 1.5 s instead of
  skipping it. The 0.4.3 → 0.4.4 diff touches only the tour's locate logic and `steps.ts`, with no styles.
- `app/(tabs)/(paychecks)/index.tsx`: removed the #407 workaround (`TOUR_RESIZE_PAUSE_MS`, the `tourSize` state and
  timer, and `enabled={tourOn && tourSize === windowSize}`). The Tour is `enabled={tourOn}` again, the same as before #407.

## Verified
- iPhone Duo (iOS 27.1, created for the job and deleted after; duoctl v0.2.1, `Runner 1`'s dev build on Metro 8082,
  `node_modules` app-kit 0.4.4): unfolded on its side, Try with sample data, tour at "1 of 5". On each step 1 to 5 I ran
  `duoctl close` and then `duoctl open`, and read the counter with `axe describe-ui` six times over 3 s after each fold.
  The counter never changed (step 1 stayed "1 of 5" both ways, so no "3 of 5"). Next from each step went to the next
  number. The last Next closed the tour (no `tourCard`). Screenshots: step 1 folded and unfolded, with the light
  fitting the amount card at each width. Step 2 lit the Mesa Health card both ways. Step 3 lit the month chart while
  folded. Step 5 lit the status column unfolded.
- Runner 1 (iPhone 17 Pro, iOS 27.0): `.maestro/qa/smoke.yaml` passes. It walks the Paychecks and Settings tours by taps.
- `bunx tsc --noEmit`, `bun run lint`, `bun test` (132) pass.
- Light mode was not looked at again: the package diff has no style changes and the app diff only changes `enabled`.

## Pitfalls
- `git ls-remote git@github.com:johnhaup/app-kit.git` fails on the runner Mac (host key), but `bun install` resolves
  the same URL. List tags with `gh api repos/johnhaup/app-kit/tags`.
