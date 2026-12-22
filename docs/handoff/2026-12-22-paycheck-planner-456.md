# App Kit v0.6.9 on iPhone: Ask sheet, paywall icon, tour themes (#456, #467, #468, #474)

No code change: `main` already pins App Kit v0.6.9 (>= v0.6.1/0.6.3/0.6.4/0.6.7), so no bump.
Typecheck, lint and 214 tests pass. Checked on `Runner 1` (iOS, dev build on Metro), frames
measured from `simctl recordVideo`. Temporary probes were local edits, reverted, never committed.

## Ask sheet (#456)
- Falls before the next rises: Erase all data with a second question queued behind it (probe).
  Cancel: the first sheet and scrim are fully gone before the second starts up. ![](456/ask-handoff.jpg)
- VoiceOver on (`axe settings set --voiceover on`): focus lands on the question text on entry,
  also for the queued one. ![](456/ask-vo-entry.jpg)
- Return to the trigger: nothing in the app passes `returnFocus`, so focus is dropped when the
  sheet leaves ![](456/ask-vo-noreturn.jpg). With a probe ref on the Erase row App Kit puts the
  cursor back on it ![](456/ask-vo-return.jpg). Wiring the app's triggers is filed as #479.
- Reduce Motion on, relaunched: sheet in, first → second question and sheet out each change in
  one video frame. ![](456/ask-reduce-motion.jpg)
- Modal provider closed mid-dismissal: probe called `router.back()` 100 ms into Cancel's fall in
  Settings. The promise resolved once (`false`) and the next question came up on the root
  provider over Paychecks. ![](456/ask-close.jpg)

## Paywall icon (#467, #468)
- Motion on: pop with overshoot, one sheen in the first second and none in the next 30 s, then
  a ~3 pt float on a 5.2 s cycle with the glow pulsing in step. Reopening replays it.
  ![](456/paywall-entrance.jpg)
- Parent rerender (system appearance light → dark → light with the paywall open): icon stays
  square, edge and glow centred, float and pulse continue in phase, no second pop or sheen.
  ![](456/paywall-timeline.jpg)
- Reduce Motion on, relaunched: fade at full size, steady glow, no sheen or float, also through
  the rerender. The native sheet still slides (system). ![](456/paywall-reduce-motion.jpg)

## Paychecks tour themes (#474)
- Appearance System, Try with sample data. Step 1 light → dark → light: fill, body, count, Skip
  and Next follow `useTourConfig`; border and green outline only in dark. No titles in either tour.
  ![](456/tour-themes.jpg) ![](456/tour-steps.jpg)
- Next: card and cutout glide together, aligned, nothing clipped. ![](456/tour-glide.jpg)
- Rotation not run: the app is portrait-locked (`app.json`), and a pool iPhone cannot be rotated
  from the command line (`axe rotate` is Duo/physical only; AppleScript on Simulator hangs).

Lesson: VoiceOver works on the simulator; the cursor shows in screenshots. With it on, tap once
to focus and `axe tap --count 2` to activate. Dismiss the one-time "VoiceOver Gestures" alert first.
