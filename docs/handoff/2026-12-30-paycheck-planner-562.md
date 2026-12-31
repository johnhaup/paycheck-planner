# Android check of Paychecks polish and Scheduled appearance; Play slot 08 and promo scene (#562)

Device: AVD `runner` (sdk_gphone64_x86_64, Android 15 / API 35, 1080x2400 @420), runner Release APK of this
branch, free tier sample data. Play media: `Pixel_9_Pro` AVD, store demo APK.

## Changed
- `src/utils/demoData.ts`: the sample budget's monthly Brightline bills (Car Payment, Internet) used the next
  paycheck's ordinal as their slot. A biweekly month's third paycheck (29th to 31st, as on capture day
  2026-12-30 since #560 puts Brightline on today) has ordinal 2, which `getLinkedSlot` clamps to 1, so Internet
  never landed on the paycheck and `ship/screenshots.yaml` failed at "Change Internet amount". Such a paycheck
  now links as "last". Test added.
- `scripts/play-assets.mjs`: missing-shot fallback for `schedule` removed; `PROMO_SCENES` gets `5-schedule`
  (`ship/play-promo/5-schedule.yaml` runs `ship/schedule.yaml`, tail 1.7 s on the two times). To stay under
  30 s: title cards 1.3 → 1.2 s and tails of scenes 2 to 4 cut by 0.2 to 0.3 s.
- Play phone set recaptured (8 raws, 8 framed en-US, slot 08 Scheduled with 7:00 AM / 7:00 PM), promo
  re-recorded: 29.1 s, 1080x1920, 30 fps, h264. Nothing uploaded.

## Verified on Android (recordings stepped as contact sheets, screenshots read)
- Paychecks: slow drag, fling, reverse mid-glide, pinned month pills, Dec/Jan pill taps, interrupted glide: no
  stutter, shift or wrong month. Animations off (reduced motion): jumps land on the month heading.
- Both tours: every highlight lands on its target (Appearance step included, at the screen's foot).
  One defect, in app-kit: the first card of each tour shows oversized and travels to its place for about
  8 frames. Filed as app-kit issue 113; no app-side fix.
- Scheduled: both time dialogs, equal time refused with the toast, 9:00 PM kept after relaunch, light → dark
  at 9:00 PM in the foreground, dark → light on resume after 7:00 AM, status and navigation bars readable in
  both, font scale 2.0 stacks the segments and the two fields.
- Maestro `smoke`, `paychecks`, `settings`: 3/3. typecheck, lint, 314 tests.

## Pitfalls
- A store demo APK without gradle: `EXPO_PUBLIC_STORE_DEMO=1 bunx expo export:embed --platform android`,
  `hermesc -O -emit-binary`, `zip -0` it over `assets/index.android.bundle` in a copy of the runner's Release
  APK, `zipalign`, `apksigner` with `android/app/debug.keystore`. Then `APK=<it> bun store:play phone|promo`.
- The schedule's minute timer is a `setTimeout`: after `adb shell date` it still fires on the old minute, so
  wait over a minute before the boundary. `adb root` during a Maestro run on another emulator made that
  run exit with nothing done.
- `store:play frame` rewrites `feature-graphic.png` and `icon-512.png` byte-different but same picture: left out.
- Play shots are dark when captured after 7 PM (Scheduled follows the real clock, not the 9:41 demo clock).

## Follow-ups
- app-kit issue 113, then pin the new app-kit here.
- Tablet sets and other locales' framed sets were not regenerated (slot 08 is phone only).
