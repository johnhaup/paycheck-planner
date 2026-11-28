# paycheck-planner-216: Welcome fades out, the paychecks fade in (2026-11-28)

## What changed and why
- `app/(tabs)/(paychecks)/index.tsx`: "Try with sample data" replaced Welcome with the whole
  Paychecks screen in one frame. A new shared value `swapFade` now carries the swap: the tap fades
  Welcome out (`JUMP_FADE_OUT`, 90 ms, the month jump's fade-out), loads the sample data when the fade
  ends, and the header and rows fade in together (`FADE`, 180 ms) once the opening jump has shown the
  list (the hasIncome effect when nothing is hidden, the `hidden` reaction otherwise).
- The fade is on the content, not the list: Welcome is wrapped in an `Animated.View`, the sticky
  header became an `Animated.View` with `swapStyle`, and `rowsFade` (cells and footer) multiplies in
  `swapFade`. Both fades keep `ReduceMotion.Never`, so Reduce Motion still fades.
- A second tap during the fade-out is ignored (`swapFade < 1`). Haptic and toast fire on the tap.

## Pitfall
- First try faded the whole FlatList (`hiddenStyle`): on iOS 27 the large title and the gear faded
  with it, so they are in the scroll view. Fade what is inside the list, never the list.

## Verified (Runner 1, iOS 27, dev build on Metro, free tier, Dark)
- `simctl io recordVideo`, luma of the middle 60% per real frame: Welcome 50.7 → 49.0, 45.4, 40.4,
  37.1 → blank 36.0 (~75 ms); then 38.2, 41.4, 43.0, 44.5, 45.5, 46.3 → 46.5 (~110 ms). At 20 fps that
  is 2 partial frames out and 2 in. Contact sheet: hero, chart, Go Pro card, headers and cards arrive
  in the same frames; the large title "Paychecks" stays at the same y throughout.
- Reduce Motion on (defaults write, cold start): same fade, ~65 ms out, ~165 ms in.
- Light mode: Welcome and the loaded list by screenshot, header background opaque once in.
- `.maestro/qa/smoke.yaml`, `paychecks.yaml`, `settings.yaml` (Erase all data, Undo) pass. tsc, lint clean.

## Notes / follow-ups
- On the dev build the list is blank ~0.9 s between the two fades: the deferred render of twelve
  months of cards (same cost as a month jump's blank on a dev build, HAU-867). Release is faster.
- Undo after Erase all data and the first income from the form fade in too (the effect), unseen
  under Settings or the sheet. Erase all data → Welcome is unchanged (Settings covers it).
- Not run on Android or the iPhone Duo; no platform-specific code.
