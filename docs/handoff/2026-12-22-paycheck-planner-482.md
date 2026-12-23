# TalkBack focus returns to the control that asked (#482)

## What was wrong
On Android #479 did nothing: after any Ask sheet TalkBack landed on the screen's title
![](482/tb-before-fix.jpg). App Kit (v0.6.9) sends its `returnFocus` event in the commit that removes
the sheet, while TalkBack still sees the screen under it as hidden, and TalkBack drops the event.

## What changed
- `src/services/ask.ts`: `ask` awaits the answer and, on Android with a `returnFocus`, sends the
  focus event again one frame later (`returnTalkBackFocus`). A null ref (the screen closed) is skipped.
  iOS is untouched. `tell` and `confirmDestructive` go through `ask`, so every caller is covered.
- `src/services/ask.test.ts` (new): the resend, the unmounted control, iOS and no-ref cases.
  `pro.test.ts` and `SettingsSyncSection.test.tsx` mock `AccessibilityInfo` too (bun module mocks
  are global, and both load the real `@/services/ask`). Pitfall: file order differs per machine, so every mock of a module must export all names any test file reads (CI failed on `AppState`); check with `bun test --randomize`.
- Root cause is App Kit's (app-kit-49). When it ships, pin it and delete `returnTalkBackFocus` and its test.

## Verified (Linux, `runner` AVD API 35, Release build, TalkBack 15, real touch gestures)
Green outline back on the control after the sheet left:
- Erase all data → Cancel, and → Back ![](482/tb-erase.jpg)
- Restore from backup → file picked in Downloads → Cancel ![](482/tb-restore.jpg)
- Payday reminder and Unpaid bill reminder, notifications denied → OK: on the switch ![](482/tb-reminders.jpg)
- Merge → Not now, delete copy → Cancel ![](482/tb-sync.jpg)
- Expenses Sort → Cancel, and → Name (list re-sorted): on the Sort button ![](482/tb-sort.jpg)
- Answered while its screen closes: Erase's Cancel with `router.back()`; Settings closed onto
  Paychecks, nothing in logcat, app alive ![](482/tb-close.jpg)
- Reminders, sync rows and the close needed a local probe (Pro forced, both sync rows forced visible,
  `router.back()` on Cancel), reverted; the rest ran on the committed code, Erase → Cancel again after.
- typecheck, lint, 217 tests pass.

## Not verified
- Spoken output (no audio on the emulator), a physical phone, real Pro or Drive behind the probed rows.

## Pitfalls
- `adb shell input tap` bypasses TalkBack and leaves its focus where it was, so it cannot show this
  bug or its fix. Write binary `input_event`s to `/dev/input/event2` (`virtio_input_multi_touch_1`,
  after `adb root`): a 0.6 s touch focuses, two 40 ms taps 80 ms apart activate. `uiautomator dump`
  returns almost nothing while TalkBack is on: read screenshots.
- Denied notifications without the dialog: `pm revoke <pkg> android.permission.POST_NOTIFICATIONS`,
  then `pm set-permission-flags <pkg> android.permission.POST_NOTIFICATIONS user-fixed`.
