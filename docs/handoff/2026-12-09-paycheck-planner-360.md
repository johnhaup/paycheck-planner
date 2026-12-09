# paycheck-planner-360: Android, Add one-time expense left the form under the keyboard

## What changed and why
- `PayDateDetail`: on Android, while a field of the one-time form is focused, a `keyboardDidShow`
  listener (react-native-keyboard-controller `KeyboardEvents`) calls the list's
  `KeyboardAwareScrollView.assureFocusedInputVisible()`, which scrolls Payee plus the card below it
  (`bottomOffset` from `OneTimeExpenseForm`) above the keyboard.
- Why: Payee is `autoFocus`ed as the form mounts. On Android the scroll view did not follow it while
  the keyboard opened (in keyboard-controller 1.22.7 `onMove` returns early while the focus's selection
  is pending, so `layout` mode grew its spacer only at `onEnd` and never scrolled); the first keystroke's
  selection event did the scroll. iOS already scrolled right, so the listener is Android only.
- `mode="layout"` and `disableScrollOnKeyboardHide` (#292) are unchanged.

## Verified (AVD `runner`, API 35, 1080x2400, dark, sample data, 3-button nav)
- Debug build on Metro, Paychecks > Brightline Co. Dec 11 > scroll down > Add one-time expense:
  - Before (this branch without the change): ONE-TIME EXPENSE header and the top edge of Payee above
    the keyboard, the rest under it (as in the issue).
  - Font scale 1.0: Payee, Amount, Cancel, Add all above the keyboard with no key typed. Back closes the
    keyboard: Cancel and Add end above the tab bar.
  - Font scale 1.3: same, form ends above the keyboard; after Back, above the tab bar. Typed Tires / 42,
    Add added "Tires" to the paycheck.
- Release APK (`assembleRelease` x86_64), font scale 1.0: same, Payee to Add above the keyboard on the tap.
- `bunx tsc --noEmit`, `bun run lint` clean.

## Not verified
- iOS (Linux machine). The new code returns early on iOS, so iOS behaviour is unchanged by construction.

## Pitfalls
- FlatList clones `renderScrollComponent` with its own ref, so a `ref` passed to the
  `KeyboardAwareScrollView` inside it stays null. Reach it with `listRef.current.getNativeScrollRef()`,
  which is the keyboard-aware scroll view's imperative handle (`assureFocusedInputVisible` on it).
- Dev builds show "Access to closed resource" LogBox errors after each Fast Refresh (expo-sqlite handle);
  unrelated, gone on a full reload.
