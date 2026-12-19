# paycheck-planner-416: app-kit v0.4.5, tour cards overlap a tall cutout instead of scrolling

## What changed
- `@johnhaup/app-kit` `#v0.4.4` → `#v0.4.5` (package.json, bun.lock by `bun install`). v0.4.5 adds `overlapCutout` on
  `<Tour>` and keeps Android's scrollbar on (`persistentScrollbar`) when a card's text has to scroll.
- `overlapCutout` passed on both tours (`app/settings/index.tsx`, `app/(tabs)/(paychecks)/index.tsx`), so the
  behaviour is the same everywhere: when a card fits on neither side of its cutout, it sits at the top or bottom of
  the safe area at its full height, covering part of the cutout. It only applies then; every other step is placed as
  before (the placeCard diff v0.4.4..v0.4.5 changes nothing else).

## Verified (Android `runner` AVD, Pixel 6, API 35, Release APK from `runner devapp`)
- Font scale 2.0, Settings first open: step 1 shows its whole text ending in "unpaid.", card at the bottom of the
  safe area over the lower part of the Notifications cutout; Next, Next, Next, Done all work (steps 2–4 complete).
- Font scale 2.0, Paychecks tour (sample data): all 5 steps complete; step 2 now covers the top of the paycheck card.
- Font scale 1.0 (pm clear, sample data): all 5 Paychecks and 4 Settings steps placed beside their cutouts as before,
  full text, no scrollbar.
- `bun run typecheck`, `bun run lint`, `bun run test` (147) pass.

## Follow-ups
- At 2.0, Settings steps 1 and 2 show the persistent scrollbar track although the whole text is visible (viewport a
  few px short of the content). Cosmetic, in app-kit: filed app-kit-14.
- iOS not checked here (Linux machine); the prop is JS only and the same code path.

## Pitfall
- `bun install` failed with "no commit matching v0.4.5" although the tag was on GitHub: bun's cached clone
  (`~/.bun/install/cache/<hash>.git`) had not seen the tag. `git -C <that dir> fetch --tags origin` fixed it.
