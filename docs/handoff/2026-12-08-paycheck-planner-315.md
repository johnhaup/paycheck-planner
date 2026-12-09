# #315 Android fold: bottom sheets stay in the first column, off the hinge

## What changed and why
- `src/hooks/useSheetColumn.ts`: on Android at a regular width (unfolded fold, tablets) a sheet's container
  gets `maxWidth: startWidth + 2 * gutter`, so its content ends in the first column. Used by Move a bill,
  Request a feature and `AmountSheet` (expense and pay amount). Folded, phones and iOS: `undefined`, as on
  main. A max width, not #298's end padding: padding sized for the old window can crush the content on a
  sheet that is still the new width for a frame.
- Cause of #298's "Move button below the screen", logged on the `fold` AVD: on unfold the sheet's content
  height changes several times in a row (1282 -> 1049 -> 1282 -> 1301 px). The last resize started while the
  grow animation was still running (translationY 217). `updateSheetContentHeightWithAnimation` took that
  in-between 217 as the resting value and cancelled the old animator with its listeners, so the sheet stayed
  217 px low. The screen's `bottom` always matched the parent's height; that part was not stale.
- `patches/react-native-screens@4.30.1.patch`, `SheetAnimationCoordinator.kt` (Android only):
  `finishContentAnimation()` (`currentContentAnimator?.end()`) runs first in
  `updateSheetContentHeightWithAnimation`, so a new resize starts from rest; `layoutBottomSheetAtHeight`
  places the sheet against the parent's current height (falls back to its own bottom). #316's hunks and the
  iOS tab hunk are byte-identical to before.
- `scripts/fold-check.sh`: `first_column` checks that the unfolded Request a feature sheet's Send button
  (`|Send$`, the button node, not its text child) ends left of the hinge and is whole (>= 80 px tall), plus
  `hinge` on the sheet.

## Verified (Release APK x86_64, `fold` AVD API 35, `emulator-5600`)
- Before the patch (column style only): Move a bill opened unfolded, fold, unfold left Move below the screen
  (shot + log above). With the patch: unfolded, folded, unfolded, folded, unfolded, twice round. Move at
  [49,1921][999,2035] unfolded (hinge 1038) and [49,2212][1031,2326] folded, each time.
- `scripts/fold-check.sh` 3/3 in a row. Shots read: unfolded request sheet in the first column with Send above
  the keyboard; folded full width with Send above the keyboard.
- `.maestro/qa/ --exclude-tags ios` on the folded fold: 5/5. `bunx tsc --noEmit`, `bun run lint`.
- Not opened: the amount sheets (Pro; no Android mock store) share `AmountSheet` and get the same style.
  Light mode not shot: the area beside the column is the sheet's `contentStyle` background, the same
  `modalBackground` token as the container. iOS not run (Linux machine; Android-only hunks and
  `Platform.OS` check).

## Pitfalls
- Move a bill without a short paycheck: the bill rows' swipe action. On the fold use `adb shell input swipe`
  on the row, then tap where the action sat; Maestro's swipe/tap on "Move <payee>" hits the row (a Pro gate).
- Build the patch from a pristine `npm pack react-native-screens@4.30.1` in a scratch git repo
  (`git diff --full-index`), not `bun patch` (it can start from an edited cache copy, see #316).
- The `fold` AVD can be in use by another app's agent (Apron was in front); a second instance needs the
  first to run `-read-only`. Relaunch the app before every shot.
- A react-native-screens bump must re-create all hunks (#315, #316, iOS tabs).
