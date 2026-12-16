# paycheck-planner-387: the first income source cross-fades in from Welcome (2026-12-15)

## What changed and why
- `app/(tabs)/(paychecks)/index.tsx`: saving the first income source from the form swapped Welcome
  for the Paychecks list in one frame. Only "Try with sample data" ran the `swapFade` cross-fade (#216).
- The cross-fade no longer lives in the sample button's handler. The screen tracks `welcomeShown`.
  When the store gets its first income source while Welcome is up (`welcomeLeaving`), the list is held at
  `NO_INCOME`, an effect measures Welcome, puts the dimmed copy over it and fades `swapFade` to 0
  (90 ms). The fade's callback (`showIncome`) then lets the list have the income, and usePaycheckScroll
  fades the paychecks in once every row is mounted, exactly as the sample path did.
- `handleTrySample` now just loads the sample data (haptic, toast) and lets the same gate run. A
  second tap is ignored because the store already has income.
- The release runs even if the fade-out is cut short, so the list can never be stuck on Welcome while
  the store has income.
- Anything that adds the first income while Welcome is up goes through the gate: the form, sample data,
  Undo after Erase all data, a restored backup, or a sync. The last three happen under a sheet, unseen.

## Verified (Runner 1, iOS 27, dev build on Metro, free tier)
- Dark, fresh install, form save recorded (`simctl io recordVideo`): Welcome dims as the sheet starts
  down, stays dimmed while the cards mount (~0.3 s on the dev build), then the hero, chart and cards
  cross-fade in over ~9 real frames (~150 ms of visible change for the 180 ms `FADE`). There is no
  single-frame cut, and the large title stays expanded with the list at its top.
- Light: same sequence on the contact sheet.
- Reduce Motion on (defaults write, cold start): same plain cross-fade.
- "Try with sample data": dims, then cross-fades as before.
- `.maestro/qa/` smoke, income, paychecks and settings (Erase all data, Undo) pass. tsc and lint are clean.

## Notes
- Not run on Android or the iPhone Duo. There is no platform-specific code.
- `sleep` in a foreground Bash call is blocked for agents. Run `simctl io recordVideo` as a background
  command and stop it with `pkill -INT -f recordVideo...` after the Maestro step.
