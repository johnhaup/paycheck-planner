# Restore from backup says nothing when the file is damaged or not a backup (#508)

## What was wrong
`handleRestore` (`app/settings/index.tsx`) answered an unusable file with `toastError`. The toast was
raised while the system document picker was still closing over the Settings modal and never drew, so
the picker closed and Settings looked as if nothing had happened.

## Change
- The refusal is now the app's `tell` sheet ("That file isn't a Paycheck Planner backup.", OK) with the
  warning haptic and `returnFocus` on the Restore row. Same string (`settings.data.invalidBackup`), so
  no locale change. A sheet also fits better: it answers something the user just asked for, and it
  stays until OK instead of leaving after 4 s.
- Nothing else changed: cancel still returns silently, a good backup still goes to
  `confirmDestructive` and the Undo toast.

## Verified (Runner 1, iOS 27.0, dev build on Metro, sample data loaded, scratch Maestro flows)
Files copied into the simulator's `File Provider Storage` (On My iPhone):
- Truncated backup (cut mid-string): sheet shown over Settings, dark and light; still there after 2 s+.
- `{"name":"my-budget","version":"1.0.0"}`: same sheet, asserted again after a 2.5 s hold.
- After both, Paychecks still shows the sample budget ($3,317.16 left over, 3 December paychecks).
- Picker closed with X: no sheet, no toast (polled 4 s).
- Good backup: "Replace all your data?" → Replace → "Backup restored" toast with Undo; Undo brought
  the sample budget back.
- `bun run typecheck`, `bun run lint`, `bun run test` (226 pass).
- No unit test added: the change is one call in a screen handler; `pickBackup`'s parsing is untouched.
- Not run on Android: the sheet is the shared `tell`, already used on this screen there.

## Pitfalls
- A sonner toast raised in the same tick a system picker resolves is lost on iOS. After a document
  picker, share sheet or other system modal, answer with `tell`/`ask`, not a toast. The success toast
  survives only because `confirmDestructive` sits between the picker and it.
- Maestro cannot tap files in the document picker by name (remote view): tap by point, whole
  percentages only (`"50%,51%"`; `17.5%` throws NumberFormatException).
- Maestro `takeScreenshot` refuses absolute paths outside its output folder: use a bare name with
  `--test-output-dir`.
