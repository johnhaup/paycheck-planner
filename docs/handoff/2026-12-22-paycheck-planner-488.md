# Pin App Kit v0.6.10, delete the returnTalkBackFocus workaround (#488)

## What changed
- `package.json`, `bun.lock`: `@johnhaup/app-kit` v0.6.9 → v0.6.10. It sends `AskOptions.returnFocus` one
  frame after the sheet has left on Android (app-kit-49), which is what the app did itself since #482.
- `src/services/ask.ts`: `returnTalkBackFocus` deleted; `ask` is the plain pass-through to App Kit again.
- `src/services/ask.test.ts` deleted (it only tested the resend). `pro.test.ts` and
  `SettingsSyncSection.test.tsx` lose the `AccessibilityInfo` and `requestAnimationFrame` mocks #482 added
  for it. `src/` is now identical to the commit before #482.

## Verified (Linux, `runner` AVD API 35, Release build, TalkBack on, real touch gestures)
Green outline on the control that asked after the sheet left, never on the screen title:
- Settings → Erase all data → Cancel, → Back, → Delete (data erased, Undo toast) ![](488/tb-erase.jpg)
- Expenses header Sort → Cancel, → Name (list re-sorted): on the Sort button; Payday reminder switch,
  notifications denied → OK: on the switch ![](488/tb-sort-switch.jpg)
- The switch needed a local probe (`useIsPro` forced true: no mock store on Android), reverted; the
  rest ran on the committed code, and Erase → Cancel again on the final build.
- typecheck, lint, 214 tests pass (`bun test --randomize` too).

## Not verified
- VoiceOver on iOS: not run, this is the Linux machine. Filed as its own ticket (see the PR).
- Spoken output (no audio on the emulator), a physical phone.

## Pitfalls
- Gestures as in the #482 note: binary `input_event`s to `/dev/input/event2` after `adb root`. Each event
  is 24 bytes (`<qqHHi`); send slot, tracking id, X, Y (0..32767 scaled from pixels), touch major,
  pressure, `BTN_TOUCH`, `SYN_REPORT` in one write, and tracking id -1 to lift. 0.6 s hold focuses,
  two 40 ms taps 80 ms apart activate. `adb shell input swipe` still scrolls with TalkBack on, and
  `input keyevent 4` is Back.
- First launch shows the tour over Paychecks and Settings: Skip it by gesture before checking focus.
