# Launch screen and animation: the pay stub, amounts paid one by one

Asked for by John in an interactive session (no ticket). Branch `launch-pay-stub`. Follows the new
icon (`2026-12-04-icon-pay-stub.md`). John picked "D, pay the bills" from five prototypes and said
the old tear was too fast: the animation has to finish, and only then fade.

## What changed
- `assets/source/splash-icon.svg` and `assets/splash-icon.png`: the icon's pay stub without the
  green field, as the animation starts (every bar grey, the total darker). The "$" is an outline
  of Arial Rounded MT Bold, so the file renders the same anywhere (`resvg -w 1024`).
- `src/components/LaunchAnimation.tsx` rewritten. The cover draws the same stub; the three amounts
  and the "$" are views over it, placed in the stub's own turned box. When `ready`: each amount
  swells and turns green (280 ms apart, 340 ms each), the total last, the "$" bumps once
  (1.36 s in all), the finished stub holds 300 ms, then the cover fades in 320 ms.
  Reduce Motion: no animation, only the fade. The calendar tear and its idle flutter are gone.

## Pitfall
- The first version started the animation on the first frame, not on `ready`. Recorded on the dev
  build it stopped after the first amount for 1 to 2 s and then finished in a rush: mounting the
  first screen holds up the UI thread. Starting on `ready` plays it evenly. The cost is that the
  stub is still while the app loads; if a Release build shows a long still stub, give it an idle
  motion, do not move the start back.

## Verified (Paycheck Planner Dev simulator, iOS 27, runner's dev build on Metro)
- Cold start recorded and read frame by frame: the stub appears, the amounts turn green top to
  bottom, the stub holds, the cover fades into Paychecks, nothing is left on screen.
- `tsc` and lint clean.

## Not verified
- The native launch screen with the new image and the cut from it to the cover: the dev build
  still carries the calendar in its asset catalog, so it showed calendar, then stub. Needs a
  fresh native build (the runner's next one).
- A Release build, a real phone, Reduce Motion, Android, and the Maestro suite.
