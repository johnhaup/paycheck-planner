# paycheck-planner-290: AmountSheet above the keyboard on Android at font scale 2.0

## What changed and why
- `src/components/AmountSheet.tsx`: on Android with the keyboard up, the container's `maxHeight` is now
  window − (keyboard − spacing.lg) − top inset − spacing.lg, the same `keyboardSpace` cap as
  `app/feature-request.tsx` (#235). Before, Android used window − top inset, which assumes the sheet lifts by the
  whole keyboard; react-native-screens lifts it by keyboard − navigation bar and stops its top at status bar + nav bar.
- Defensive: on the `runner` AVD the old cap did NOT hide Save at scale 2.0 in any case I could reach (see below),
  so this only matters for taller content (a long payee/source name wrapping at large text, long locale strings).

## Verified (AVD `runner` API 35, Debug build on Metro, `EXPO_PUBLIC_STORE_DEMO=1` + `paycheck-planner://demo` for Pro)
- font_scale 2.0, keyboard up: bill amount sheet (Rent), paycheck amount sheet (Mesa Health), and the tallest
  variant (override saved: Save + "Use usual amount"), the last one with the old cap and with the new one: identical,
  buttons fully above the number pad.
- font_scale 1.0: bill amount sheet (Car Registration) lays out normally with the fix.
- `bunx tsc --noEmit` and `bun run lint` clean.

## Follow-ups / pitfalls
- A sheet that really overflows (a very long payee name at 2.0) was not constructed; the cap is the same as the
  verified feature-request one.
- Amount sheets are Pro-gated and the mock store is iOS only: on Android start Metro with
  `EXPO_PUBLIC_STORE_DEMO=1`, then open `paycheck-planner://demo`. Bill amount: tap the amount on the pay date
  screen (on the Paychecks list the first tap opens the pay date); paycheck amount: the edit icon there.
- Fast refresh does not re-measure an open sheet: close and reopen it. Use a per-ticket Metro port and a private tmp
  dir (`/tmp` is shared with other agents); never `pkill -f` a broad pattern.
