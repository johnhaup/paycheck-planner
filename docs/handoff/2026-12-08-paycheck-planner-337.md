# #337: iPhone Duo sets captured in every listing locale (2026-12-08)

Work in progress: the all-locale capture is running. This note is updated when it ends.

## What changed
- `scripts/duo-screenshots.mjs`: `openTab` taps the sidebar toggle again (up to 3 times) when the tab is not on
  screen. In ja the toggle's tap after the paycheck detail was dropped every run, and `tap()` then swiped the list
  8 times and failed.
- `scripts/duo-screenshots.mjs`: when `duoctl close` fails (hinge at 0° but the inner screen stays active, which
  made every locale after ar-SA fail), the Duo is rebooted once and closed again.
- `ship/screenshots.yaml`: `waitForAnimationToEnd` before tapping "Move a bill"; a tap while the scroll settles
  only stops it and "To paycheck" never shows (en-US failed there once, ar-SA in #327).

## Verified so far
- Fresh `Duo Runner 1 #337` (iOS 27.1, duoctl v0.2.1 c6ff3e9, Runner 1's dev build, store-demo Metro on 8137).
- ja captured and framed; read the folded 01 and unfolded 02: Japanese UI and captions, and the unfolded summary's
  "すべて支払い済みにする" wraps on two lines beside an intact payee and date (the #336 fix is in the shots).
- en-US, bn-BD, ca captured; the reboot recovery fired once (bn-BD) and worked.
- tsc and lint pass.

## Upload
- App Store Connect, read 2026-12-08: only 1.2.0, `WAITING_FOR_REVIEW`; no editable version, so no upload.
  Still to run once a version is editable: `bun store:asc-media duo` (from a checkout holding the framed sets).
- The non-en-US framed sets are gitignored, so they exist only in this worktree; the upload job has to capture
  them again (`bun store:screenshots:duo`) unless it runs here.

## Open
- ar-SA fails on the inner screen at the "short" banner (`… · Mesa Health به عجز بمقدار …`); to investigate.
