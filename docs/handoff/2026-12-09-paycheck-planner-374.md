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
  started with `nohup … &!`. About 6 minutes per locale on one Duo.
- Run 1 reached gu-IN…no (14) before its cap; the cap reset the worktree mid-loop, so every later locale
  failed with `Script not found`. Run 2 did or-IN…zh-Hant (19) on two Duo simulators at once
  (`#374` and `#374b`, the same Metro), half the list each: about 9 minutes per locale per simulator,
  so roughly 1.6× the throughput of one. Parallel uploads to different locales do not clash.

## Verified
- `bun store:audit ios` (19:05): `APP_IPHONE_DUO:10`, `APP_IPHONE_67:8`, `APP_IPHONE_65:8` in all 50
  locales, 1.3.0 still `DEVELOPER_REJECTED`, "both stores match the repo".
- Read-only API check of every Duo set: 10 shots, all `COMPLETE`, shots 1-5 1398×2034 (folded),
  6-10 2007×2853 (unfolded), 50/50.
- Read zh-Hant folded 01 and unfolded 02, or-IN folded 03 and unfolded 05: localized captions and app
  text, ₹ in or-IN, the list-plus-detail layout unfolded. Runner 1 (standard iPhone) unchanged.

## Lessons
- `bun store:audit ios` first: it shows the version state and every locale's set counts in one call.
- A long capture loop must not outlive the run that started it: the next run's checkout breaks it.
  Split a long locale list over two Duo simulators instead of one long loop.
