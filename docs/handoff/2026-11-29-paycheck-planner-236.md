# #236 Cold start: dark launch screen with the app mark, cross-fade into the app

## What changed
- `expo-splash-screen` (~58.0.15) is a direct dependency, with its config plugin in `app.json`:
  `image ./assets/splash-icon.png`, `imageWidth 120`, `contain`, `backgroundColor #14171C`
  (the dark palette's `screenBackground`, `slate950`). One colour for both phone appearances on
  purpose: the app starts Dark whatever the phone is set to, and the launch screen cannot know the
  in-app theme. Android gets the same colour and mark (`splashscreen_background`, `splashscreen_logo`).
- `assets/splash-icon.png` was Expo's template placeholder (grid and circles). It is now the
  calendar mark from `assets/source/icon.svg` without the icon's background, exported from
  `assets/source/splash-icon.svg` (`rsvg-convert -w 1024 -h 1024`).
- `app/_layout.tsx`: `setOptions({ fade: true, duration: 250 })` (iOS cross-fade), and `HideSplash`
  hides on the next `requestAnimationFrame` instead of in the effect itself.

## Pitfall: the effect hid the splash before the first screen was drawn
Hiding in `HideSplash`'s `useEffect` (right after `initDatabase`) uncovered a blank white root view
for ~8 frames (400 ms, dev build) before Paychecks drew: the effect runs before the native mount
of the tabs. Old builds hid this behind the white launch screen. One rAF (what expo-router does for
its own auto-hide) was enough in every run; a dark `RCTRootViewBackgroundColor` did not help
(tried and removed: the white is not the RN root view).

## Verified (Runner 1, iOS 27, dev build, default Dark theme)
- `simctl io recordVideo` cold starts at 20 fps, 2× Light appearance, 1× Dark: launch screen is
  #14171C with the mark, cross-fades into Welcome; max frame-to-frame change after launch 7/255
  (Light) and 20/255 (Dark, the dev-only Metro "Downloading" banner); no frame brighter than 49/255.
  Before: frame diff 221/255, ~8 white frames.
- Built app's `Assets.car`: `AppIcon`, `SplashScreenBackground`, `SplashScreenLogo`.
- `expo prebuild --platform android` (inspected, then deleted): colors/styles carry #14171C + logo.
- `smoke.yaml` passes; `tsc`, lint clean.

## Follow-ups / not verified
- Android launch screen on a device or emulator (Android 12+ masks the icon to a circle; check the
  calendar's corners are not clipped).
- Someone who picked Light in Settings gets dark launch screen → light app as a 250 ms cross-fade,
  not a cut (Android has no fade option).
- `runner devapp` reused the worktree's generated `ios/` without prebuild, so an `app.json` change
  after the first devapp did not reach the build; move `ios/` aside and `devapp --rebuild`.
