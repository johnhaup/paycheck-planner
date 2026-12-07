# #298 Android foldable: every screen folded and unfolded (Pixel 9 Pro Fold)

## What changed and why
- The November walk (HAU-669, 2026-11-23) left modals as one full-width column. On the unfolded Fold that
  ran every row, field and button across the hinge. Settings, Expense form, Income form, What's New and
  Language/Currency (`SettingsChoiceList`, now a ScrollView) now use `AppColumns`
  (`src/components/AppColumns.tsx`): two columns split at the window's middle on a regular width, one
  column otherwise. A fold changes only styles, so typed text and focus stay.
- Paywall: the feature list is in the first column and the purchase footer is pinned in the second.
- `AppDatePicker`: the Android date and time dialogs are laid out once, so after a fold the dialog kept its
  unfolded size and its last weekday was cut off. While a dialog is open, a new window size reopens it.
- Fold case: `scripts/fold-check.sh` and `.maestro/fold/1..3`. Maestro cannot fold, so the script folds
  with `adb emu`. It checks the hinge split, that no control sits on the hinge, and that the process
  survives. The flows cover the expense form with the number pad up, and Request a feature with text,
  across fold and unfold. The script clears a `cmd device_state` override first.
- Bottom sheets stay full width, as on main. See the follow-ups.

## Verified (Release APK, `fold` AVD API 35, `emulator-5600`)
- `scripts/fold-check.sh` 3/3 passes in a row.
- Walked unfolded (before = main APK, after = this branch) and folded: tabs, Settings, paywall, Language,
  Request a feature, Expense form, Income form, Move a bill (open, fold, unfold), date dialog (open, fold,
  unfold), light mode. Rotation is ignored (portrait lock). Shots: branch `qa-screenshots`, `2026-12-07-298/`.
- Not opened on a device: What's New (a Release build of the same version never shows it), and the amount
  sheets (Pro; the mock store is iOS only). iPhone Duo not checked (Linux machine).
- `bunx tsc --noEmit`, `bun run lint`.

## Follow-ups and pitfalls
- #315: bottom sheets still cross the hinge. In one column, react-native-screens placed a re-grown
  `fitToContents` sheet against the old window's bottom, which left Move off screen. Reverted.
- #316: after unfolding with the keyboard up, Send sometimes stays under it (same on main). The flow runs
  `hideKeyboard` first.
- On zsh, `$c:r...` in `git push origin $c:refs/...` is a history modifier. Use `${c}`. Run bash helpers
  with `bash`: zsh arrays start at 1.
- Another agent may share the `fold` AVD (Plate Weight came to the front mid-walk). Relaunch before shooting.
