# paycheck-planner-230: expo-cloud-sync v0.4.8 (a refused Google sign-in shows its error)

## What changed and why
- `package.json` pins `github:johnhaup/expo-cloud-sync#v0.4.8`; `bun.lock` resolves it to `#9a607e7` (was v0.4.2,
  `#c01767b`). bun also re-hoisted `@expo/ws-tunnel` in the lockfile (no version change).
- v0.4.8 (knit-wit-73): Android `authorizeAsync` rejects with Google's `ApiException` when the consent activity
  returns `RESULT_CANCELED` with an error in `data`; null (cancel) only for no `data` or a `CANCELED` status.
  Before, a refused sign-in looked like a cancel: no toast, no haptic.
- No app code change. `SettingsSyncSection.handleSignIn` already calls `toastError(settings.sync.android.signInError)`
  on a rejected `signIn()`, which plays `hapticWarning` (the app's error haptic).
- Module notes read from v0.4.3 to v0.4.8: v0.4.3 iOS keeps sending after a conflict batch, "Last synced" only with
  nothing pending, 400-record batches, busy timeout on merges; v0.4.4 parallel first upload, removed again in v0.4.5;
  v0.4.6 the native sync call no longer holds the JS event queue; v0.4.7 no `syncing` from an Android cycle that
  stops at a gate (off / signed out). None changes the public API (`useCloudSync`, `installSync`,
  `CloudSyncProvider`), so nothing app-side to apply. Native code changed (Swift and Kotlin): needs a new build.

## Verified (Linux, AVD `runner` `-read-only -no-window`, Google account on device, dark)
- Release APK (prebuild --clean, assembleRelease x86_64), re-signed with a throwaway keystore so Google refuses it.
- Settings > Sync, signed out: switch off/disabled, hint, Sign in with Google.
- Sign in → "Choose an account" → Back: section unchanged, no toast, no vibration from the app.
- Sign in → pick the account: Play services fails the reauth step (`bgit: [8] Unknown error`), the app shows the
  "Couldn't sign in with Google. Try again." toast, and `dumpsys vibrator_manager` logs a 223 ms effect from
  `com.johnhaup.paycheckplanner` at 23:17:06.139, 12 ms after the failure.
- `bunx tsc --noEmit`, `bun run lint`, `bun test` (52 pass).

## Not verified
- The `UNREGISTERED_ON_API_CONSOLE` status itself (this AVD fails one step earlier with status 8; same code path).
- No control run on v0.4.2 on this AVD (Knit Wit saw the silent cancel there, knit-wit#61).
- iOS: v0.4.3 to v0.4.6 change `CloudSyncEngine.swift` and the JS engine; iOS sync needs a check on a Mac
  (iCloud-signed-in simulator or device). Filed as paycheck-planner-241.

## Pitfall
- The `runner` AVD has a copy of the app signed with another key; a re-signed APK needs `adb uninstall` first
  (harmless on a `-read-only` instance). Headless here: `-no-window` (no Qt display).
