# 395: Income and Expense forms, green save button glowed through the keyboard

**Cause:** iOS 27's keyboard is translucent. Anything green the form scrolls under it (the save
button, the selected icon tile, a selected chip) shines through the keys.

**Change:** `src/components/KeyboardBackdrop.tsx`, an opaque strip in `modalBackground` that sits
exactly behind the keyboard and follows it (`useReanimatedKeyboardAnimation`, height 0 when closed).
Both forms render it after the form, inside the screen's `SafeAreaProvider`, so it covers whatever
scrolls under the keys. Nothing else moves: with the keyboard closed the button is where it was;
with it up the button scrolls out above the keys and saves. Chosen over hiding the button (as 248 did
for the FAB) because it also covers the icon tile and chips. iOS only: Android's keyboard is opaque
and the hook would also set Android's resize mode, so the component renders nothing there.

**Verified (Runner 1, iPhone 17 Pro, iOS 27, dev build on Metro 8082):**
- Without the backdrop (baseline): green band behind q–p and 1 2 3 on the Income form.
- With it, Dark: Income form, number pad on pay amount, no tint on any row or the top edge; letter
  keyboard on Name, none. Scrolled with keys up, "Add income source" sits above the keys; tapping it
  saved the source.
- Expense form, Dark, Amount focused, scrolled slowly top to bottom on a screen recording (frames
  read at 2 fps, one at full size): the button and the green "P" icon tile slide under the keyboard
  edge and vanish, no glow in any frame.
- Light: Income edit form, number pad, no mint band; "Update income source" above the keys after a scroll.
- Keyboard closed: Expense form's button at its usual place. tsc and lint pass.
- Not checked: Android (renders nothing there), iPhone Duo (sheet bottom assumed at screen bottom).

**Pitfall:** the dev app stopped taking Metro updates mid-session, and after `simctl terminate` plus
`runner devapp` it loaded no bundle from 8082 at all (Metro's log, `~/runner/sims/metro-8082.log`,
showed no request), so a first "fixed" screenshot was stale. Put a visible marker in the screen to
prove an edit reached the app, and relaunch through Maestro `launchApp` with `--initialUrl`.
Maestro's `tapOn` on a button hidden under the keyboard taps the key on top of it.
