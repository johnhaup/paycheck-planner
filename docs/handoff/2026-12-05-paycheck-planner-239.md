# Android launch screen check (#239, follow-up to #236 and #258)

Check only, no app change: the expo-splash-screen config (`image splash-icon.png`, `imageWidth 120`,
`#14171C`) is right on Android as it is.

## How it was checked
`bunx expo prebuild --platform android`, `./gradlew assembleRelease -PreactNativeArchitectures=x86_64`,
installed on the `runner` AVD (API 36, x86_64; the old 1.2.0 build had to be uninstalled first,
version code downgrade). Cold start (`am force-stop` + `am start`), `adb exec-out screencap` and a
`screenrecord` cut into frames, with `cmd uimode night no` (system Light) and `night yes` (Dark).
- Prebuild: `splashscreen_background` #14171C; `splashscreen_logo` is the pay stub on a 288dp
  transparent canvas, mark 120dp in the middle. The Android 12 circle mask is 192dp, the mark box
  is 120dp, so nothing is clipped (stub corners, holes and `$` fully visible in the screenshots).
- Light and Dark phone: same dark #14171C screen, stub centred. The system theme does not change it.
- Hand-over: splash, then `LaunchAnimation` cover (120dp, centred), frames show the stub at the same
  size and place, no jump, no white frame inside the app; the cover fades into Paychecks.
  The only light pixels are the emulator's own window-open animation edge, outside the app.

## Pitfalls
- `adb install -r` of a Release build over a newer installed one fails silently with
  `INSTALL_FAILED_VERSION_DOWNGRADE` when output is piped through `tail`; the screenshots then show
  the OLD app (Expo placeholder splash). Check the install result.

## Not verified
- Real device / Samsung (OEM splash masks), iOS (config unchanged).
