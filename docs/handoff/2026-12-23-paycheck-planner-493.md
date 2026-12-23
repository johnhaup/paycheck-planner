# Pin App Kit v0.6.11, iOS order of the Ask `returnFocus` post (#493)

## What changed
- `package.json`, `bun.lock`: `@johnhaup/app-kit` v0.6.10 → v0.6.11 (app-kit-51). It sends the Ask
  sheet's `returnFocus` one frame after the sheet has left on iOS too. No app code changed.
- `bun.lock` is edited by hand to the two App Kit lines (tag and commit `5ff816a`): `bun install`
  also re-hoisted `@expo/ws-tunnel`, which is not this ticket. `bun install --frozen-lockfile` passes.

## Verified (Runner 1, iOS 27.0, dev build on Metro, bundle grepped for v0.6.11)
lldb breakpoints from the brain (`apps/sonic-casts/qa.md`, 455 and #462 entries) on
`UIAccessibilityPostNotification` (1001) and `setAccessibilityElementsHidden:`, Maestro driving.
Order each time: hide YES, post for the question, hide NO, **then** the post for the asking control
with `hiddenAncestor = 0`:
- Erase all data, Restore from backup, Merge into this iCloud account, Turn off and delete iCloud
  copy: after Cancel (Not now for Merge) and after a tap outside. Pass, all eight.
- Payday reminder and Unpaid bill reminder switches (notifications denied → notice): after OK, twice
  each. Pass; the post's view is the 48×28 switch (it has no label of its own, so print the view).
  A tap outside does not close an OK-only notice, so that path does not exist for them.
- Expenses Sort: not App Kit's path on iOS (the ref is null; `focusBarButton` posts only while
  VoiceOver runs), so no 1001 post shows without VoiceOver. Unchanged by this pin; #481 checked it.
- Local probes, reverted: `locked = false` (the switches are Pro), `pickBackup` returning the current
  budget (no document picker), Merge and Delete copy rows forced visible (no iCloud account).
- Looks: sheets and Settings unchanged, dark and light ![](493/erase-sheet.jpg)
  ![](493/erase-after.jpg) ![](493/erase-light-sheet.jpg) ![](493/erase-light-after.jpg)
  ![](493/merge-sheet.jpg) ![](493/payday-after.jpg)
- typecheck, lint, 214 tests pass.

## Left for another machine
- Android TalkBack: focus returns to the asking control after Cancel (recorded with `runner result`).
- Phone with VoiceOver, spoken output (optional in the ticket): not run.

## Pitfalls
- Ask choice ids in this app are `askChoice-cancel` / `askChoice-main` (`ask-cancel` is Sonic Casts).
- Settings rows are labelled "Erase all data, " (trailing hint): match `"Erase all data, .*"`; the
  sheet's label is title plus body, match `"Erase all data\\?.*"`.
- Maestro `rightOf: "Payday reminder"` does not hit the switch; use `id: payday-reminder-switch`,
  and a whole-number point for the Unpaid switch (`"85%,38%"`; `37.6%` crashes Maestro).
