# #284 Rating ask at a good moment, Rate row and More apps in Settings

**Changed**
- `expo-store-review` added (native module: **the next build needs a fresh native build**). `app.json` gets
  `ios.appStoreUrl` and `android.playStoreUrl`, which `StoreReview.storeUrl()` reads.
- The moment: income set up, at least 3 bills (set-asides do not count), and a paycheck opened on a 3rd
  different day. `useReviewPrompt` (in `PayDateDetail`, so both the pushed screen and the Duo side pane)
  records the day, then 2 s later, if that paycheck is still the focused screen (not under the paywall, a
  form or a sheet) and the app is active, checks `shouldAskForReview` (`src/utils/reviewPrompt.ts`, tested)
  and `isAvailableAsync()`, records the ask and calls `requestReview()`. Once per app version, never
  within 120 days; open days reset after each ask. Off in store-demo builds.
- State: `useReviewStore` → settings rows `review.openDays`, `review.askedVersion`, `review.askedAt`, all in
  `DEVICE_SETTINGS` (per phone, never synced). Its `legacyKey` is a dummy; that store never used AsyncStorage.
- Settings: "Rate Paycheck Planner" under Feedback (`openReviewPage`: iOS `storeUrl()?action=write-review`
  as `itms-apps:` then https; Android `market://` then the Play listing). "More apps" section at the very
  bottom from `src/constants/moreApps.ts`, filtered by platform `onSale`; hidden when empty.
- `runner store` on 2026-12-04: only Plate Weight is on sale on iOS; none of the four is in production on
  Play, so Android shows no More apps section today. Apron and Knit Wit have no App Store id in the brain
  or repos; add `appStoreId` when they go on sale. Icons are each app's `assets/icon.png` at 132 px.
- 6 new strings in all 45 locales (app names stay Latin, like "Paycheck Planner" in every locale).

**How the gate was tested** (Runner 1, dev build on Metro): seeded the SQLite db with 1 income + 3 bills
and `review.openDays` set to two past days, opened a paycheck: no sheet at 0 s, the system rating sheet at
~3 s, and `askedVersion "1.2.0"`/`askedAt` written. No sheet and no ask recorded for: only 2 days, 2 bills,
same version asked 200 days ago, other version asked 30 days ago.
Settings in Dark and Light; More apps hidden with every flag off. Rate and Plate Weight rows hand an
`itms-apps://` link to the system; the simulator has no App Store, so Safari says the address is invalid
(expected; a device opens the App Store). `.maestro/qa/` settings, paychecks, smoke pass. tsc, lint,
`bun test` (60) pass.

**Not verified:** Android (Play in-app review, `market://` links) — no emulator on this Mac; the review
sheet on a real device (TestFlight never shows it).

**Pitfall:** synced tables refuse hard deletes (cloud-sync trigger); seed test data with `deleted_at`.
Maestro matches a SettingsLinkRow as `.*Rate Paycheck.*`, not the exact label.
