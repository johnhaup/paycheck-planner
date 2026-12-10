# #374: iPhone Duo screenshots for the 33 missing locales on 1.3.0 (2026-12-09)

## What was done
- No app or script change. Captured and uploaded the `APP_IPHONE_DUO` set (first five folded, first five
  unfolded, 10 per locale) for gu-IN through zh-Hant, the 33 locales #346's runs did not reach.
- 1.3.0 was `DEVELOPER_REJECTED` (editable) at the start; nothing was submitted for review.

## Setup that worked
- `xcrun simctl create "Duo Runner 1 #374" "iPhone Duo" com.apple.CoreSimulator.SimRuntime.iOS-27-1`, boot,
  install Runner 1's dev build (`simctl get_app_container`). Deleted at the end.
- duoctl v0.2.1 (c6ff3e9) cloned into a `mktemp -d`, its `bin/duoctl` passed as `DUOCTL`.
- `EXPO_PUBLIC_STORE_DEMO=1 CI=1 bunx expo start --dev-client --port 8174` (its own Metro, not the runner's 8082).
- Driver script, per locale up to 3 tries: `bun store:screenshots:duo <l> && bun store:asc-media duo <l>`,
  started with `nohup … &!`. About 6 minutes per locale.

## Verified
- See the results section below and the issue comment.

## Lessons
- `bun store:audit ios` first: it shows the version state and every locale's set counts in one call.
