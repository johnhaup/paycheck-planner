# #346: Duo screenshots in all 50 locales, capture and upload (2026-12-08)

## State: nothing captured, nothing uploaded
- App Store Connect, read 2026-12-08 through the API (`/v1/apps/{id}/appStoreVersions?filter[platform]=IOS`):
  one version only, **1.2.0 `WAITING_FOR_REVIEW`**. No 1.3.0 exists yet. Nothing is editable, so `bun store:asc-media duo`
  would stop at "No App Store version open for edits". Nothing was uploaded.
- Step that stopped: step 3's precondition, checked before step 1. The 50-locale capture (step 2, 4-8 hours) was not run:
  the non-en-US framed sets are gitignored and die with the worktree, so a capture without an upload in the same job is lost.
- Not tried on purpose: creating a version by hand. ASC answers 409 while the only version waits for review, and
  `docs/handoff/2026-12-08-version-1.3.0.md` says not to touch the 1.2.0 submission outside `runner release` (replace mode).

## When it can run
- An editable window opens only when a version sits in `PREPARE_FOR_SUBMISSION` (or a rejected state):
  - during `runner release paycheck-planner` after it creates 1.3.0 and before `store:review` submits it, or
  - after Apple finishes 1.2.0/1.3.0 and the next version is created in App Store Connect.
  Once 1.3.0 is submitted it is `WAITING_FOR_REVIEW` too, so the release itself closes the window again.
- Then, in one job: clone duoctl v0.2.1 (`git clone --branch v0.2.1 https://github.com/skarol/duoctl`, not kept on the
  Mac), a fresh iPhone Duo on iOS 27.1, Metro with `EXPO_PUBLIC_STORE_DEMO=1`, then
  `DUO_SIMULATOR=<UDID> DUOCTL=<path> METRO_URL=http://127.0.0.1:<port> bun store:screenshots:duo` (re-run failed
  locales), `bun store:asc-media duo`, and check 10 `APP_IPHONE_DUO` shots COMPLETE per locale.

## Checked on this machine (2026-12-08)
- iOS 27.1 runtime and the iPhone Duo device type exist; `maestro`, `axe`, `rsvg-convert` on PATH; duoctl is not (clone it).

## Lesson
- Check the ASC version state first: it is one API call and decides whether the multi-hour capture is worth starting.
