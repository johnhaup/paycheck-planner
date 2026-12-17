# paycheck-planner-406: pin app-kit v0.4.3 (tour card placed by its natural height)

## What changed
- `@johnhaup/app-kit` `#v0.4.1` → `#v0.4.3` in package.json, lockfile by `bun install` (commit e7150d9). This brings
  v0.4.2 too: an optional per-step `cardGap` (default 16, the old margin; the app sets none, so nothing moves).
- v0.4.3: TourOverlay places the card by the text's content height plus the footer (`naturalCardHeight`), not the
  card's onLayout height that `maxHeight` had already clipped. JS only, peer deps unchanged, no native rebuild.

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build on Metro)
- Scratch Maestro walks of both tours, a screenshot of every step: dark and light at the default size, dark at XXXL.
  Every card shows its full body text, Next/Skip/count below it, above or below its cutout as before.
- iPhone Duo (iOS 27.1, created and deleted): fold cycle (folded → open on its side → folded) on every step of both
  tours. Every card is complete in all three states. That was the frame change; on iPhone the app is portrait-only
  and has no split screen.
- tsc, lint, `bun test` (132) pass.

## Found, not caused here
- On the Duo, refolding during Paychecks step 1 or 2 jumps the tour to step 3. Same on v0.4.1 (swapped the pin back
  and ran the same script), so it is older than this change. Filed paycheck-planner-407.

## Left for another machine
- Android: both tours plus split screen / fold mid-tour, filed paycheck-planner-408.

## Pitfalls
- zsh does not word-split `$VAR` (`set -- $cfg`, `D="python3 duoctl"; $D ...`): use bash or a function.
- `duoctl elements | grep '"N of 5"'` reads the tour step without a screenshot; useful for timing fold bugs.
