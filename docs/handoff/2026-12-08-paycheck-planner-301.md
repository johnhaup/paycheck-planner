# #301 Android check: rating sheet at bill paid, paycheck paid, setup finished (check only, no app change)

Checked what #299 (`askForReview` in `src/services/reviewPrompt.ts`) does on Android. The ask is the
PlayCore logcat line `ReviewService : requestInAppReview` (Release builds too); taps by `adb input tap`
with timestamps, since Maestro settles ~1.5 s after a tap and cannot open Settings "right after".

## Device: `play-test` AVD (API 36, Play Store, signed in), Play-installed build
Installed from the Play Store page (Early Access, versionCode 34, installer `com.android.vending`).
- **Setup finished** (fresh install: 1 income, then bills one by one): no ask after the income, bill 1 or
  bill 2; ask after bill 3's save.
- **Bill paid**, Paychecks card (sample data, Dec 11 Brightline card) and Pay date screen: ask ~1.5 s
  after the tap lands. None on unmark; none when marked and unmarked within 0.3 s; none when Settings
  (card) or the Pro paywall (Pay date pay-amount pencil) was opened 0.3 s after marking.
- **Mark all paid**: the Undo toast is up at 1.5 s with no ask; ask ~4.6 s after the tap. Mark all paid
  then Undo at 0.8 s: no ask.
- **Sheet**: every ask got `onGetLaunchReviewFlowInfo` but Play showed nothing and never started
  `PlayCoreDialogWrapperActivity`: **Play's quota** (this account saw the sheet on 2026-12-05, #286).
  expo-store-review calls `launchReviewFlow` with it; a no-op ReviewInfo under quota completes at once.

## Gate
Release APK built by `android-gate.sh` from this branch, `runner` AVD (API 35): `.maestro/qa/` smoke, income,
expenses, paychecks, settings **5/5 passed**; `pro` (tagged `ios`) failed at "Buy for $2.99" because run by hand
without `--exclude-tags ios` (no Play billing there). The standalone script stopped at boot on
`EMU: unbound variable` (`emu_down` before any emulator started), so boot/install/Maestro were run by hand
with its commands; its `maestro test` line has no `--exclude-tags ios` either. The `runner` AVD is
`google_apis` without the Play Store (its `com.android.vending` 1.8 stub has no review service:
"Unable to start service ... BIND_IN_APP_REVIEW_SERVICE: not found"), so the gate can never show the sheet
and `steps/rating-sheet.yaml` passes after its 4 s wait. Its "Not now" tap was not exercised on Android.

## Pitfalls
- A sideloaded build of a package that is live on Play gets no review flow: Finsky logs
  `com.johnhaup.paycheckplanner is installed but certificate mismatch` and PlayCore just unbinds. #286's
  debug-build sheet predates the Play listing. Test the review sheet on a Play-installed build.
- #286 says "runner AVD (API 36, Play image)": that was `play-test`; `runner` is API 35 `google_apis`.
- `play-test` is shared (Plate Weight showed its sheet there at 02:07 the same day). It now holds the
  Play-installed Paycheck Planner instead of #286's debug build.

## Not verified
- The sheet itself at each moment (Play quota). Needs a tester account with fresh quota, or an
  internal app sharing build (sheet shows every time there, Submit disabled).
