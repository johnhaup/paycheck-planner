# VoiceOver focus after an Ask sheet on App Kit v0.6.10, iOS (#489)

## What changed
Nothing in the app. This is the iOS check of #488 (App Kit v0.6.10, `returnTalkBackFocus` deleted).

## Results (Runner 1, iOS 27.0, dev build on Metro of f7a8d1c, real VoiceOver via `axe settings set --voiceover on`)
The sheet took the cursor (on the question) each time, so the cursor seen afterwards was sent back.
- Payday reminder switch, notifications denied, Pro bought on the mock store → OK: cursor on the
  switch. Pass, twice (sheet opened with VoiceOver already on) ![](489/vo-payday.jpg)
- Expenses → Sort → Cancel: cursor on the Sort button. Pass ![](489/vo-sort-cancel.jpg)
- Expenses → Sort → Name: list re-sorted, cursor on the Sort button. Pass ![](489/vo-sort-name.jpg)
- Settings → Erase all data → Cancel: cursor on the Erase all data row. Pass ![](489/vo-erase-cancel.jpg)
- Settings → Erase all data → Delete: **not on the row.** Data is erased and the cursor ends on the
  "All data erased / Undo" toast, then stays as an empty outline under the title once the toast has
  left ![](489/vo-erase-delete-toast.jpg). Not on the screen title either.

## Why Delete differs: the toast, not App Kit
- Control with no question at all: Settings → Restore purchases. The "Pro restored" toast takes the
  cursor the same way ![](489/vo-toast-control.jpg) and leaves the same empty outline.
- Probe (reverted): `handleErase` skipped `eraseAllData()`, so Delete showed no toast. Cursor back on
  the Erase all data row ![](489/vo-erase-delete-probe.jpg). App Kit's `returnFocus` works for a
  choice as for Cancel, so there is nothing to fix in App Kit and no workaround was added.
- Filed as #491 (toast takes VoiceOver focus in Settings and strands it).

## Not verified
- A physical iPhone, spoken output (the simulator check reads the cursor from screenshots).
- typecheck, lint and tests were not re-run: the branch changes no code.

## Pitfalls
- VoiceOver swallows about half of `axe tap --count 2`: loop until `axe describe-ui` shows the sheet's
  choice label (or no longer shows it) instead of trusting one double tap.
- Do not scroll with `axe swipe` loops while hunting a row: flings overshoot and a slow swipe can land
  as a tap (it opened Safari from More apps). With VoiceOver off, a scratch Maestro
  `scrollUntilVisible` with `centerElement: true` puts the row on screen, then read its `AXFrame`.
- `axe touch --down` without `--up` blocks every later axe command ("Another AXe command is using...").
