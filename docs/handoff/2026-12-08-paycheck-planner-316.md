# #316 Android fold: Request a feature's Send stayed under the keyboard after unfolding

## What changed and why
- Cause (logged on the `fold` AVD): react-native-screens computes a form sheet's keyboard lift
  (`translationY`) only in IME animation frames (`SheetAnimationCoordinator.handleKeyboardInsetsProgress`).
  On an unfold with the keyboard up, the last frame the sheet gets is a non-IME insets animation carrying
  the keyboard's in-between height (563 px). The final 780 px arrives with no IME animation. The decor-level
  `SheetDelegate.onApplyWindowInsets` did not fire either: `InsetsObserverProxy` holds the decor view's
  single listener slot, and keyboard-controller takes it. So the lift stayed at -485 instead of -702.
- `patches/react-native-screens@4.30.1.patch` (Android hunks; iOS unchanged): `requestKeyboardTranslationSettle()`
  re-reads `ViewCompat.getRootWindowInsets(screen)` and recomputes the lift on a post. It runs after every IME
  animation, after every other insets animation, and on every global layout of the sheet. It does nothing
  while an enter/exit, keyboard or content-height animation owns `translationY`.
- `.maestro/fold/3-unfolded-again.yaml`: asserts Send with the keyboard up (the `hideKeyboard` moved after it).
- `scripts/fold-check.sh`: `above_keyboard` checks the keyboard is up and Send's bottom is above the IME's
  visible top (`dumpsys window`, `type=ime ... visibleFrame`), folded after part 2 and unfolded before part 3.
  A Maestro `assertVisible` cannot see this on its own: the keyboard is another window.

## Verified (Release APK x86_64, `fold` AVD API 35, `emulator-5600`)
- Before (APK from #298): Send bottom 1521 px, keyboard top 1372 px. The new check flags it.
- First attempt (decor-level insets hook only): 4/5. With debug logs, the failing run showed no insets
  callback after the unfold. The final fix logged `ty -485 -> -702` on the run that hit the bug.
- Final: `scripts/fold-check.sh` passed 6/6 in a row. Each run checks Send above the keyboard folded and
  unfolded, the text kept, and the keyboard still up.
- Folded at font scale 1.3 and 2.0: Send above the keyboard. `runner` AVD (1080x2400) at 1.0 and 2.0: Send
  above the keyboard; closing the keyboard drops the sheet back. `.maestro/qa/` (`--exclude-tags ios`) 5/5.
- `bunx tsc --noEmit`, `bun run lint`.

## Follow-ups and pitfalls
- iOS is untouched (Android-only hunks), but this was not run on iOS on this Linux machine.
- `bun patch <pkg>` re-prepares `node_modules/<pkg>` from bun's cache copy. That copy can be an earlier edited
  version, not the pristine package. Keep your final files elsewhere, copy them back, then run
  `bun patch --commit`. Delete the `.bun-tag-*` hunk it adds at the top of the patch.
- Upstream candidate: react-native-screens' sheet keyboard handling ignores window resizes (foldables,
  multi-window). Worth an issue upstream with the log above.
