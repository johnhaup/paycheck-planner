# #346: Duo screenshots in all 50 locales, capture and upload (2026-12-08)

## State (in progress, second job, 2026-12-09)
- First job: App Store Connect had only 1.2.0 `WAITING_FOR_REVIEW`, nothing editable, nothing captured or uploaded.
- Second job: `bun store:audit ios` shows **1.3.0 `DEVELOPER_REJECTED`** (John pulled 1.2.0), so it can be edited.
  Merged `origin/main` first so the capture has #347 (RTL move sheet padding) and #351 (Gregorian dates in ar-SA).
- en-US captured, framed (committed, refreshed with main's fixes) and uploaded: 10 `APP_IPHONE_DUO` shots.
- The other 49 locales: a driver captures one locale, uploads it at once (`bun store:asc-media duo <locale>`) and
  then moves on, with up to three passes over the failed ones. Uploading each locale right away means a job cap
  loses at most the locale in progress. Final per-locale result: see the end of this note.
- Do not submit 1.3.0 for review here: it goes after the media tickets 339, 346 and 279.

## Setup that worked
- `xcrun simctl create "Duo Runner 1 #346" "iPhone Duo" com.apple.CoreSimulator.SimRuntime.iOS-27-1`, boot, install
  Runner 1's dev build (`simctl get_app_container F593F599-… com.johnhaup.paycheckplanner`).
- duoctl v0.2.1 (c6ff3e9) cloned into a `mktemp -d` scratch, passed as `DUOCTL=<scratch>/duoctl/bin/duoctl`.
- `EXPO_PUBLIC_STORE_DEMO=1 CI=1 bunx expo start --dev-client --port 8146` in the worktree.
- One locale (capture + frame) takes about 7 minutes; 49 take about 6 hours.

## Lessons
- Check the ASC version state first: one API call decides whether the multi-hour capture is worth starting.
- The background Bash tool stops a command after 2 hours: start the multi-hour driver with `nohup … &!`.
- Upload per locale inside the capture loop, not once at the end.
