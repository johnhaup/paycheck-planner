# #299 Review prompt: ask at every good moment, no throttles of our own

**Before** (#284): `useReviewPrompt` in `PayDateDetail` recorded each day a paycheck was opened
(`review.openDays`) and, 2 s after opening one on a 3rd different day with income + 3 bills, called
`requestReview()`; then `review.askedVersion`/`review.askedAt` blocked it for the same version and 120 days.

**Now**: `askForReview(moment, stillHolds)` in `src/services/reviewPrompt.ts`, called at three moments:
- `bill-paid`: a bill toggled to paid (Pay date screen row/swipe, Paychecks card row). Not on unpaid, and
  not on the auto-mark when a payment link opens (the browser sheet is up).
- `paycheck-paid`: Mark all paid (header button and the embedded one).
- `setup-finished`: the income or bill save in `income-form`/`expense-form` that takes the budget from not
  set up to set up (≥1 income, ≥3 bills, set-asides excluded; `finishesSetup` in `src/utils/reviewPrompt.ts`,
  tested), read from item counts. Editing never asks; the inline one-time form on a paycheck does not either.
After 1.5 s (Mark all paid: 4.5 s, after its 4 s Undo toast, `UNDO_TOAST_MS`) it asks only if the app is active, the root stack's top route is `(tabs)` (no form, sheet,
paywall or Settings), and `stillHolds()` (bill still paid / budget still set up), so Undo cancels it.
Off in store-demo builds. `__DEV__` logs `[review] requestReview: <moment>`.
Deleted: `useReviewPrompt`, `reviewStore`, the `review` settings store and its 3 `DEVICE_SETTINGS` keys.
TestFlight phones keep stale `review.*` rows in `settings`; nothing reads them (they may now sync; harmless).

Rate row in Settings unchanged: `openReviewPage` links to the write-a-review page, never the prompt.

**Maestro**: the simulator shows the sheet on every request, so `.maestro/steps/rating-sheet.yaml` waits
4 s for "Not now" and taps it (optional; TestFlight and Play may show nothing). Used in `paychecks.yaml`
after Mark Internet paid and when Mark all paid's Undo was missed, and in `catalog-seed.yaml`.

**Verified** (Runner 1, dev build on Metro): sheet ~1.5 s after a bill marked paid on the Pay date screen
and on a Paychecks card; ~4.5 s after Mark all paid (none at 3 s while Undo shows; none after Undo); fresh
install: none after the income or bills 1-2, sheet on the Expenses tab after bill 3, none after bill 4;
none when Settings was opened right after marking paid; none when unmarking. `.maestro/qa/` 6/6, tsc, lint,
`bun test`.

**Pitfalls**: Expo Router wraps the root stack in a `__root` route, so `getRootState()`'s top route is
never `(tabs)`; walk down to the level that holds it. RN `console.log` does not reach the simulator's
os_log; the `[review]` line shows only in Metro.

**Not verified**: Android Play sheet at these moments (no emulator here); a TestFlight/App Store build.
