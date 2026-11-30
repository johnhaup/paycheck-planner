# paycheck-planner-241: iOS check of iCloud sync on expo-cloud-sync v0.4.8

## What changed and why
- No app code change. #230 moved expo-cloud-sync to v0.4.8 and was checked on Android only; v0.4.3 to v0.4.6
  change `CloudSyncEngine.swift` (400-record batches, keeps sending after a conflict batch, "Last synced" only
  with nothing pending) and the JS engine. This ticket checks them on iOS.
- `.maestro/qa/settings.yaml`: after the Sync check (iOS) and the Google Drive check (Android) the flow scrolled
  back up until `Currency, .*` was visible. Since #233 added the Feedback rows, that stops with the Language row
  under the translucent sheet header. Maestro counts it as visible, `tapOn: "Language, .*"` hits the header and
  the Language sheet never opens ("Español" is visible fails). It failed every run on `main` with no change
  on this branch. The flow now scrolls up to `Light` (the Appearance segments), which leaves Language fully clear.

## Verified (Runner 1, iPhone 17 Pro, iOS 27, Debug dev build on Metro)
- `runner devapp` rebuilt the dev client (installed 23:25 on 2026-11-29, after the v0.4.8 merge); the binary
  holds `CloudSync/CloudSyncEngine.swift` and launches.
- `-cloudSyncMock YES`, sample data: Settings > Sync shows the switch on, "Last synced Nov 29 at 11:26 PM" and
  Turn off and delete iCloud copy, in dark and light.
- No iCloud account (the pool simulator has none): the switch is off, dimmed, ignores a tap, under "Sign in to
  iCloud in the Settings app to sync.", in dark and light.
- `.maestro/qa/`: 6/6 pass on the dev build (9m 54s) with the scroll fix; settings failed
  twice in a row without it. `bunx tsc --noEmit` and `bun run lint` are clean.

## Not verified
- Real CloudKit with a signed-in iCloud account, and two devices (simulator has no Apple ID; HAU-787 is still open).
  The batching and conflict paths only run against real CloudKit.
- The Android side of the flow change (same `Light` segment on Android; the Linux gate runs it).

## Pitfall
- `scrollUntilVisible` UP to a row counts it as visible while it sits under a translucent header. Scroll to a
  row above the one you tap.

## Merge of main
- `origin/main` merged in; `.maestro/qa/settings.yaml` conflicted because #243 (#240) fixed the same scroll by scrolling up to `Language, .*`. Took main's version, so this branch's `Light` scroll is dropped and the file equals main's. The branch now carries only this note.
