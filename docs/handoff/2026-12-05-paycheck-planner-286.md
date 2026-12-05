# #286 Android check: Rate row, More apps, rating prompt (check only, no app change)

Checked what #284/#285 added on the `runner` AVD (API 36, x86_64, Play Store image, signed in).

## Results
- **Rate row**: Settings → Feedback → "Rate Paycheck Planner" (last row). Release build of `c49015d`.
  Logcat: `VIEW market://details/...` handled by `com.android.vending` (Play bottom sheet, "Paycheck
  Planner: Budget (Early Access)", Uninstall/Update). With Play disabled (`pm disable-user
  com.android.vending`): the `market://` start fails (result -91), then `https://play.google.com/...`
  opens in Chrome. Play re-enabled afterwards.
- **More apps**: Settings scrolled to the very bottom, the last row is "Rate Paycheck Planner"; no section.
- **Rating prompt**: Debug build from this branch on Metro, "Try with sample data" (2 incomes, 9 bills),
  `review.openDays` seeded to `["2026-12-02","2026-12-03"]`, opened the Dec 11 paycheck. No sheet at 0.5 s;
  at ~2.5 s `requestReview()` ran (PlayCore `requestInAppReview`) and the **Google Play in-app review
  sheet showed** (stars, Not now / Submit). Not now → back on Paychecks, no crash (0 FATAL). Settings rows
  after: `openDays []`, `askedVersion "1.2.0"`, `askedAt` set. The app was sideloaded (`installer=null`),
  yet this Play image shows the sheet; a real non-Play install may show nothing (`isAvailableAsync`).

## How to seed on Android (pitfalls)
- A Release APK is not debuggable: no `run-as`, and the shell cannot set the clock. Build
  `./gradlew assembleDebug -PreactNativeArchitectures=x86_64` (~3 min), `adb reverse tcp:8081`, open
  `exp+paycheck-planner://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081`, dismiss the dev menu.
- Stop the app, pull `files/SQLite/paycheck-planner.db` (+ `-wal`, `-shm`) with `run-as ... cat`, edit on
  the host (`settings(key,value,updated_at)`, value is JSON), `wal_checkpoint(truncate)`, delete wal/shm on
  the device and `cat` the db back.
- `adb install` of a debug build over a Release one needs an uninstall first.
- `pkill -f` with a pattern that appears in your own command line kills the shell.

## Not verified
- A Play-installed build (internal track): whether the sheet shows there and Play's quota.
