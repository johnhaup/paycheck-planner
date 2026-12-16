# paycheck-planner-388: rows no longer flash their pressed highlight when a scroll or swipe starts

**What changed.** New `src/hooks/useRowHighlight.ts` (`useRowHighlight(style, color, onPress)`) returns the
props for a row or card `Pressable`: the HAU-446 `rowPressed` background, `unstable_pressDelay` 130 ms
and the press callbacks. A touch that turns into a scroll or a swipe-to-delete is cancelled before the delay
runs out, so the row never lights. A tap shorter than the delay is lit from `onPress` for 130 ms
(`TAP_FLASH`), the one callback a cancel never fires. Used by `PaycheckCard` (header, "No bills yet" row,
"Move a bill" row; React Native `Pressable`), `ExpenseRow` and `IncomeSourceRow` (gesture-handler
`Pressable`, unchanged). Settings rows still use `highlightOnPress` (not in the issue; they rarely start a scroll).

**Why not the obvious ones.**
- gesture-handler 3's `Pressable` (`v3/components/PressableWithTouchable`) flushes a still-pending delayed
  press-in on *every* press-out, including a cancel, so `highlightOnPress` plus the delay shows nothing on a
  quick tap. A minimum lit time on `onPressOut` would light cancelled scrolls again. Hence lighting from `onPress`.
- Do not switch Expense/Income rows to React Native's `Pressable` (the previous WIP did): f553947 moved them
  to gesture-handler's so the release after a swipe-to-delete does not also open the edit sheet.
- `node_modules/react-native-gesture-handler/src/components/Pressable` is `LegacyPressable` in RNGH 3;
  the exported `Pressable` is `src/v3/components/Pressable.tsx`. Read the right one.

**Verified** on `Runner 1` (iOS 27.0, dev build on Metro), sample data, screen recordings cut into frames
with ffmpeg:
- Paychecks, dark and light: scroll starting on the Mesa Health header, no lit frame. A tap lights the
  header (about 240 ms) until the Pay date push starts.
- Expenses, dark: scroll starting on Rent and a left swipe on Groceries, no lit frame. The swipe left the
  row open with no sheet. A tap on Car Payment lit it before the Expense sheet opened.
- Income: drag on Mesa Health and a left swipe on it, no lit frame. A tap on Brightline (light) lit it before
  the Income source sheet opened.
- `bunx tsc --noEmit`, `bun run lint` clean. Maestro on Metro: `income` passed; `expenses` passed on the 4th
  run (earlier runs failed at form steps: Yearly tap, a row label read mid-update), and so did `main` in 1 of 2;
  `paychecks` fails at the same step ("30", keystrokes dropped while typing Haircut) on this branch and on `main`.
  Flaky on the shared dev build, not this change; the Release gate is the judge.

**Pitfall.** In Maestro, tapping a row at 50% x on Expenses hits the payment-link icon (hitSlop) of rows
that have one, and opens the in-app browser, not the edit sheet. Tap rows at about 25% x.
