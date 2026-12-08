# #337: iPhone Duo capture fixed for every listing locale (2026-12-08)

## What changed
- `ship/screenshots.yaml` (the cover set, and the iPhone set): "Move a bill" is reached with short swipes
  (`repeat: while: notVisible`, 60%→40%) instead of `scrollUntilVisible`, whose one long swipe left the row at
  y≈62 pt on the 466×678 cover, under the navigation bar. The tap then hit the bar, iOS scrolled the list to the top,
  and "To paycheck" never showed (ar-SA every run, en-CA and he often). `centerElement: true` did not help. The row is
  usually on screen already, so no swipe happens.
- `scripts/duo-screenshots.mjs`: the inner-screen move scene relaunches the app first. In ar-SA, opening
  `paycheck-planner://demo?short=1` from the Income tab leaves `duoctl elements` returning `[]` for good (screen
  fine; rotating or toggling the sidebar does not bring it back; a relaunch does). `tap()` now saves a screenshot of
  the inner screen when it gives up and prints the path. Also from the earlier round: `openTab` retries the sidebar
  toggle, and a failed `duoctl close` reboots the Duo once.
- Tried and dropped: a `repeat: while: notVisible: To paycheck` retry around the tap (it re-taps while the sheet is
  still sliding up, on a row the sheet now covers).

## Verified
- `Duo Runner 1 #337` (iOS 27.1, duoctl v0.2.1 c6ff3e9, Runner 1's dev build, store-demo Metro on 8137),
  `DUO_SIMULATOR=<UDID> DUOCTL=… METRO_URL=… bun store:screenshots:duo <locales>`.
- With the final code: ar-SA, he, en-CA, ja, hi captured and framed, none failed. Read: ja and hi (app and captions in
  the language; the unfolded summary's payee and date intact beside a wrapped Mark all paid, so #336 is in), he, ar-SA.
- Cover column of status bar and tab bar on the trailing edge, and Hijri months in ar-SA, are correct (#327).
- `bunx tsc --noEmit`, `bun run lint`, `maestro check-syntax ship/screenshots.yaml`.

## Left to do (filed as tickets)
- App Store Connect, read 2026-12-08: only 1.2.0, `WAITING_FOR_REVIEW`; nothing editable, no upload. The non-en-US
  sets are gitignored and do not survive a runner job, so capture and upload belong in one job once a version is
  editable: `DUO_SIMULATOR=<UDID> METRO_URL=<store-demo Metro> bun store:screenshots:duo` (5-10 min per locale; re-run
  the failed list), then `bun store:asc-media duo`, then check 10 `APP_IPHONE_DUO` shots COMPLETE per locale.
- RTL on the Duo cover: the move sheet's right-aligned title runs under the system's status column (ar-SA 04-move).

## Lessons
- A runner job that hits its cap mid-capture deletes the worktree under the script: "No app locale for …" for every
  remaining locale follows. Not a script bug.
- When duoctl finds nothing, check `duoctl elements` is not simply `[]` before suspecting the label regex.
