# Android: Send behind the keyboard on a re-open at large text · #522

## What changed
`patches/react-native-screens@4.30.1.patch` only (`SheetAnimationCoordinator.kt`): the sheet asks for its
keyboard lift again after every content resize (`finalizeBottomSheetLayoutUpdates`) and when its enter
animation ends. No per-screen offset; both amount sheets and Request a feature go through it.

## Why
At font scale 2.0 Request a feature opens at its natural height and is capped (`useKeyboardSheetStyle`)
only once JS knows the keyboard height, after the keyboard is up. The lift is
`min(container - sheet height, keyboard) - navigation bar`, so it was first computed for the taller sheet,
and the shrink animation puts that same lift back when it ends. The right lift then came only from the
global layout listener of #316, through `parent.requestLayout()`; when that pass does not reach the
listener the stale lift stays. The issue's numbers match exactly with three-button navigation (126 px):
natural height 1593, lift 2400 - 1593 - 126 = 681 instead of 757, Send bottom 1551 instead of 1475.
At scale 1.0 the sheet is never capped, so nothing goes stale.

## Verified (Release APK, runner AVD and fold AVD, font scale 2.0)
- The bug did not reproduce here before the fix: about 60 opens (Settings route and link, gestures and
  three buttons, both AVDs, host CPU loaded) all had Send clear. The fix follows from the code and the
  issue's numbers, not from a failing run turned green.
- After: Send bottom 1475 / keyboard 1517 on the phone, 1333 / 1372 on the fold unfolded, opens 1-3,
  dark and light; phone also with three buttons.
- Bill and pay amount sheets: phone Save / Use default amount end at 1591, number pad at 1633; fold 1440 / 1479.
- Fold: opened folded, unfolded with the keyboard up (Send 1333 / 1372), then two more opens, same.
- typecheck, lint, 260 tests.

## Follow-ups and pitfalls
- #525 (filed): when the activity was started by a link (`am start -a VIEW` after force-stop, or after
  leaving with Back), the sheet is lifted 191 px too far (status + navigation bar) and its title is under
  the status bar. Was there before this change. Start from the launcher before opening a link when measuring.
- On the fold the number pad sometimes does not come up on the first open by link; tap the field.
- Amount sheets are Pro: open them by route (`paycheck-planner://expense-amount?expenseId=demo-electric&payDate=<Mesa date>&sourceId=demo-mesa`).
- Compare Send with the keyboard in the same navigation mode as the report: the stale lift hides only
  13 px with gestures and 76 px with three buttons.
- `bun patch --commit` adds a `.bun-tag-*` stanza at the top of the patch; delete those three lines.
