# #308 Android: acknowledge Pro purchases found by a read, re-read on foreground

## What changed and why
- Google Play refunds and revokes a purchase that is not acknowledged within 3 days. Only the purchase
  listener called `finishTransaction`, and Play does not send a purchase made outside the app (a promo
  code redeemed in the Play Store) or one whose listener never ran (app killed) through the listener.
  The iOS assumption "an unfinished transaction replays on the next launch" does not hold on Play.
- `src/services/pro.ts`: `refreshProEntitlement` sets the entitlement as before, then on Android (not the
  mock store) calls `finishTransaction({ purchase, isConsumable: false })` once for each Pro purchase
  with `isAcknowledgedAndroid === false` (`unacknowledgedProPurchases`). A failure is swallowed and is
  retried on the next read; an in-flight set keyed by purchase token stops a launch read and a
  foreground read from both acknowledging. Restore (Settings, paywall) goes through the same read.
- `useProEntitlement`: on Android an `AppState` "active" listener re-reads purchases (Google's advice for
  purchases made outside the app). iOS keeps reading only at launch, so iOS behaviour is unchanged.
- `src/services/pro.test.ts` (new, bun test): a stand-in for expo-iap's store. "unacknowledged purchase
  at launch gets finished" (one call, with the purchase, `isConsumable: false`); an acknowledged one or
  another product is not finished; a failed acknowledgement keeps Pro and retries on the next read;
  on iOS nothing is finished; a refund takes Pro away.

## Verified
- `bun test` (71 pass), `bunx tsc --noEmit`, `bun run lint`.
- Android emulator `runner` (API 36, Play image), Debug build on Metro with temporary `console.log`s in
  `refreshProEntitlement` (removed before commit): one read at launch, and one more each time the app came
  back from Home (count 1 → 3 → 4); no FATAL in logcat, Paychecks screen normal. Play billing there answers
  `BILLING_UNAVAILABLE` (result 3), so the read throws and is ignored as before; no purchase to acknowledge.

## Not verified / follow-ups
- A real unacknowledged Play purchase (promo code redeemed in the Play Store with the app closed). Needs a
  Play-installed build (internal track) and a promo code; check in Play Console › Order management that
  the order shows as acknowledged and is not refunded after 3 days.
- iOS: no code path changed there (guarded by `Platform.OS`); the iOS gate's `pro.yaml` covers it.

## Pitfalls
- bun's `mock.module` is process-wide: a test that mocks `@/localization/i18n` must export everything
  any other test file imports from it (`formatOrdinal`), or an unrelated test fails with a missing export.
