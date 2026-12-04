# 248: Expenses search, add button glowed through the keyboard

**Cause:** `AppFab` stays on screen while the Expenses search field is focused; the translucent
keyboard shows its green glow at the lower right.

**Change:** `AppFab` reads `useKeyboardState((s) => s.isVisible)` (react-native-keyboard-controller)
and treats the keyboard like losing focus: it shrinks away while the keyboard is up and bounces back
when it closes. Applies to every screen with the FAB.

**Verified (Runner 1, dark, iPhone 17 Pro, catalog seed):** `./scripts/catalog.sh 35-expenses-search`
shows no button or glow at the lower right (the faint green under the keys is the Expenses tab icon).
After the keyboard closes the button is back at its usual place, and tapping it opens the Expense form.
tsc and lint pass. Not checked: light mode, Android.

**Pitfall:** `catalog.sh` takes a simulator name (`CATALOG_SIMULATOR="Runner 1"`), not a UDID, and
needs a `catalog/` dir to exist for its final gallery step (its shot is already copied by then).
