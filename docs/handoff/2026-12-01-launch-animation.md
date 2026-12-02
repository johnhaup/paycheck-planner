# Launch animation: the calendar page tears off before the app appears

Asked for by John in an interactive session (no ticket). Branch `splash-animation`.

## What changed
- `src/components/LaunchAnimation.tsx` (new): a cover drawn over the whole app that copies the native
  launch screen (the mark at 120pt, centred, on #14171C), drawn with `react-native-svg` from the
  shapes of `assets/source/splash-icon.svg`. The "$" is an outline of Helvetica Neue Bold, so it
  needs no font. When the database is ready it turns the page below the
  header up and over the header (rotateX to 165 degrees around the header's lower edge; the back is
  blank), then fades the cover out while the mark grows to 1.12. About 560 ms. It takes no touches
  and is hidden from accessibility, then unmounts.
- Reduce Motion: no tear, only the fade.
- `app/_layout.tsx`: `HideSplash` is gone. `DatabaseReady` (inside `SQLiteProvider`) tells
  `RootLayout`, which passes `ready` to `LaunchAnimation`, rendered after the provider so it is
  mounted under the native screen from the first frame.

## Idle flutter (same day, after John found the mark "frozen" before the tear)
- The cover hides the native screen as soon as it is drawn, not when the database is ready, and
  the page's lower edge lifts and settles on a loop (`IDLE_LIFT`, `IDLE_MS`) until `ready`. The
  tear then runs from wherever the page is. Tear 440 ms, fade starts at 220 ms.
- In the dev build the flutter stutters while the bundle loads; not seen in a Release build yet.

## Pitfalls
- The hand-over is a straight cut (John's call, 2026-12-01; the first version cross-faded for 200 ms).
  In simulator recordings of the dev build the native launch screen's header reads #00E277 and
  anything drawn in JS reads #26DE81, the launch image from the asset catalog in an RN `Image`
  included (tried, no gain, dropped). Not known whether a phone shows that difference. If the cut
  shows a green jump in TestFlight, the cause is on the native side (how the launch storyboard
  draws the image), not the cover.
- The dev build cannot show the cut: expo-dev-client dissolves its own launcher into the app.
  The gate's Release simulator apps in DerivedData on both workers were stale (no CloudSync module,
  no launch image), so swapping a fresh `main.jsbundle` into one did not work either.
- End the cover from the animation's own callback (`scheduleOnRN`), not a `setTimeout`: on a busy
  launch the UI thread starts the animation later than JS starts the timer, and the timer cut it off.
- `simctl io recordVideo --codec h264` dropped the end of every recording on the Air; `--codec hevc`
  kept it.

## Verified (Paycheck Planner Dev simulator, iOS 27, runner's dev build on Metro)
- Cold start recorded at 60 fps: the cover sits exactly on the native mark, the page turns over, the
  cover fades into Paychecks; nothing is left on screen afterwards.
- `smoke.yaml` passes; `tsc` and lint clean.

## Not verified
- A Release build (no dev launcher between the native screen and JS), and a real phone.
- Reduce Motion.
- Android: the system launch screen draws the mark at its own size and has no fade, so the hand-over
  may jump there. Noted on #239.
