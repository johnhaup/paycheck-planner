# paycheck-planner-304: Android check of Standard Settings and What's New (#302, #309)

**Change**: one line in `app/settings.tsx`. On Android 13+ (API 33) the version-line tap copies with no
"Version copied" toast: the system already shows its own clipboard preview with the copied text, so the toast
said it twice (Android's copy guidance). iOS and Android 12 and below keep the toast; the haptic stays everywhere.

**Verified on Android** (AVD `runner`, API 35, Release APK of this branch, `assembleRelease` x86_64):
- Order: Pro; Notifications; Behavior (auto-mark, Currency); Appearance; Data (Google Drive sync, Back up,
  Restore, CSV, Erase); Help & Feedback (Contact, Request, Rate, Share, What's New switch); About (Restore
  purchases, Privacy policy); Version. No Terms of use row. No More apps (no app is on sale on Android yet).
- Share: Android sheet "Sharing link" with `https://play.google.com/store/apps/details?id=com.johnhaup.paycheckplanner`.
- Notifications denied (`pm revoke` + `pm set-permission-flags ... user-set user-fixed`, launched with `monkey`):
  "Notification settings" row + hint under the reminders; tap opens `Settings$AppNotificationSettingsActivity`
  (APP_NOTIFICATION_SETTINGS) for the app. Switched on there, Back: the row is gone.
- Contact support: Gmail compose, To the support address, subject "Paycheck Planner support", body
  "Paycheck Planner 1.2.0 (1)" / "Android 35". Discarded, never sent.
- Restore purchases: on `runner` (google_apis image, no Play billing) → "Couldn't reach the store…" error toast.
  On `play-test` (google_apis_playstore, the Play internal-track build 1.2.0 (34)) → "No Pro purchase found for
  this account". Knit Wit was put back in front there afterwards.
- Version tap: clipboard holds "Paycheck Planner 1.2.0 (1)" (system preview shows it).
- What's New: `whatsNew.seenVersion` set to `"1.1.0"` with `run-as … sqlite3` (value is JSON, keep the quotes),
  relaunch: sheet shows the shared highlight and "Sync budgets and settings with Google Drive" (tag stripped,
  iCloud line gone); Details lists only shared + Android lines (no iCloud, iOS 17, iPhone Duo). Seen became
  1.2.0; next cold start shows no sheet.
- `.maestro/qa/settings.yaml` passes on the emulator (before and after the change). tsc, lint, `bun test` (71) pass.

**Pitfalls**
- Maestro `launchApp` re-grants POST_NOTIFICATIONS even after `pm revoke`; launch with `adb shell monkey` to test denied.
- `run-as` needs a debuggable build: add `debuggable true` to `buildTypes.release` in the generated
  `android/app/build.gradle` (gitignored, prebuild regenerates it) for local checks only.
- Gmail on the AVDs is signed in to the business account but with account sync off; still discard test drafts.
- screenrecord writes frames only on change: a still tile is not proof a toast never showed; time screenshots after
  the store call (Play billing failure takes ~3 s on `runner`).

**Not verified**: "Pro restored" on Play (the play-test account owns no Pro); iOS unaffected by the change (Platform guard).
