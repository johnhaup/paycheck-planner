# 397: Pay date one-time form, tab bar showed through the keyboard

**Cause:** iOS 27's keyboard is translucent. On Pay date the native tab bar (NativeTabs, a
UIKit view above every JS view) stays mounted under the keyboard, so its green/grey icons glowed
through the bottom row. #395's `KeyboardBackdrop` is a JS view, so it cannot cover the tab bar.
I tried it first in `PayDateDetail`: screenshot unchanged, the ghost stayed.

**Change:** `app/(tabs)/_layout.tsx` hides the tab bar (`NativeTabs hidden`) while the keyboard
is up, from `keyboardWillShow` / `keyboardWillHide` (iOS only). It reappears as the keyboard goes.
Income/Expense forms are modals, so unaffected.

**Verified (Runner 1, dev build on Metro):** Dark and Light, Payee focused: bottom row clean.
Dark, Amount focused after the "Car Registration" chip: number pad clean. Keyboard closed
(Cancel): tab bar back, layout as before. `paychecks.yaml` fails at the "30" step (Payee shows "haie", autocorrect) with and without this change; everything before it passes. tsc and lint pass.

**Pitfalls:** Metro served my edits but the app showed a stale label marker; a native tab label
does not update live, so test with a visible change such as `hidden={true}`. BSD sed needs `-i ''`.
Maestro `takeScreenshot` only writes into its own output folder; use `simctl io screenshot`.
Maestro `hideKeyboard` cannot close the number pad (no return key); tap Cancel.
