# #346: Duo screenshots in all 50 locales, capture and upload (2026-12-08)

## State (third job, 2026-12-09 ~03:10–05:00 UTC)
- App Store Connect: **1.3.0 `DEVELOPER_REJECTED`**, editable. Do not submit it here (it goes after media tickets 339, 346, 279).
- Second job (no note of it survived) uploaded en-US and ar-SA…es-MX (13 locales, 10 `APP_IPHONE_DUO` each, COMPLETE)
  and left fr-CA as an empty set. This job's per-locale results are in the PR and the issue comment.
- **ar-SA's unfolded set was wrong**: its "detail" shot showed the amount sheet still open. Cause, an app bug: every
  amount field used `parseFloat`, which reads "٨٥" (Arabic number pad) as NaN, so Save refused it; a decimal comma
  ("84,99", de/fr/…) was cut to 84. New `src/utils/parseAmount.ts` (native digits of every in-app script, ٫ ٬, decimal
  comma) replaces `parseFloat` in the five amount screens; `parseAmount.test.ts` covers it.
- `scripts/duo-screenshots.mjs` now fails a locale when Save leaves the amount sheet open, instead of shooting the
  number pad as the next scenes.

## Verified
- Debug Duo, ar-SA, real Arabic pad: "٨٥" + Save closes the sheet and the paycheck shows ٨٥,٠٠ (before: toast
  "Enter a valid pay amount", sheet stays).
- Runner 1 (iPhone 17 Pro, en): new bill with "84,99" lists $84.99.
- `bunx tsc --noEmit`, `bun run lint`, `bun test` (78 pass).

## Setup that worked
- `xcrun simctl create "Duo Runner 1 #346" "iPhone Duo" com.apple.CoreSimulator.SimRuntime.iOS-27-1`, boot, install
  Runner 1's dev build. duoctl v0.2.1 (c6ff3e9) cloned into a `mktemp -d`, passed as `DUOCTL`.
- `EXPO_PUBLIC_STORE_DEMO=1 CI=1 bunx expo start --dev-client --port 8146`. One locale: capture + frame + upload ≈ 6 min.
- Driver: a queue file of locales; each is `bun store:screenshots:duo <l> && bun store:asc-media duo <l>`, 3 tries.
- `bun store:audit ios` lists every locale's set counts; check states (COMPLETE) through the API.

## Lessons
- Check the ASC version state first: one API call decides whether the multi-hour capture is worth starting.
- Start the multi-hour driver with `nohup … &!`; upload per locale so a job cap loses at most one locale.
- A Metro left running from an earlier job did not see a new file (`UnableToResolveError` for `@/utils/parseAmount`)
  while the runner's fresh one did: restart a long-lived Metro after adding files.
- Read every uploaded RTL set: a scene that silently fails still uploads (ar-SA did, in job two).
