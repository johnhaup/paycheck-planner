# Launch animation: the calendar page tears off before the app appears

Asked for by John in an interactive session (no ticket). Branch `splash-animation`.

## What changed
- `src/components/LaunchAnimation.tsx` (new): a cover drawn over the whole app that copies the native
  launch screen (the mark at 120pt, centred, on #14171C), drawn with `react-native-svg` from the
  shapes of `assets/source/splash-icon.svg`. The "$" is an outline of Helvetica Neue Bold, so it
  needs no font. When the database is ready it hides the native screen, turns the page below the
  header up and over the header (rotateX to 165 degrees around the header's lower edge; the back is
  blank), then fades the cover out while the mark grows to 1.12. About 760 ms. It takes no touches
  and is hidden from accessibility, then unmounts.
- Reduce Motion: no tear, only the fade.
- `app/_layout.tsx`: `HideSplash` is gone. `DatabaseReady` (inside `SQLiteProvider`) tells
  `RootLayout`, which passes `ready` to `LaunchAnimation`, rendered after the provider so it is
  mounted under the native screen from the first frame.

## Pitfalls
- iOS draws the launch image's green more saturated than the same hex in a view (#00E277 against
  #26DE81 in a simulator recording; paper and background match). So the native screen still
  cross-fades into the cover (`setOptions({ fade: true, duration: 200 })`) and the tear starts after
  it. A hard cut would show a small colour jump.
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
