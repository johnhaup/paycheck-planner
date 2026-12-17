# paycheck-planner-260: spotlight tours on Paychecks and Settings

## What changed
- `@johnhaup/app-kit/tour` (already a dependency): a `TourProvider` over the root stack (Paychecks' tour dims the
  native headers and tab bar) and one in the new `app/settings/_layout.tsx` (Settings is a native modal above the
  root provider). `app/settings.tsx` moved to `app/settings/index.tsx`; the shared X is `ModalCloseButton`.
- Paychecks tour (5 steps): amount, first card (no-bills text when there are no bills), month chart, tab bar, gear.
  Starts when the list first has content, after Welcome's fade, the launch animation and the 4 s sample toast.
  Tab bar and gear are native: lit by rectangles in `app/(tabs)/(paychecks)/index.tsx`, with measured iPhone Duo
  cases (status column folded / on its side; gear 148 pt from the edge unfolded upright, where the tab step is dropped).
- Settings tour (4 steps, screen order so the light only moves down): Notifications, Appearance + Hide cents, Sync,
  Data. Waits for the modal's `transitionEnd`.
- **Show tips again** in Help & Feedback (brain Standard Settings name, not the issue's "Show the tour again"):
  resets both flags and closes Settings.
- Flags: `tour.paychecksSeen` / `tour.settingsSeen` in the `settings` table, in `DEVICE_SETTINGS` (never synced),
  untouched by Erase. Decided once on the first launch with no rows (`decideTours` in `src/db/init.ts`): an income
  source already there = an update = both seen. `-skipTips` (iOS launch arg) and the store demo build mark both seen.
- Maestro: `-skipTips` on every `launchApp` in qa, catalog, fold and ship screenshot flows; Android has no launch
  args, so qa flows call `steps/skip-tour.yaml` under `when: platform: Android`. `smoke.yaml` walks both tours by text;
  `settings.yaml` taps Show tips again and skips both. New `src/localization/locales.test.ts` checks the new keys in
  all 45 locales.

## Verified (Runner 1, iOS 27; iPhone Duo iOS 27.1 created and deleted)
- Smoke walk screenshots: every step lights the right part, dark and light; hand-added income shows the no-bills
  text; Erase + sample data shows no tour; Arabic + XXXL: gear lit on the left, card step skipped when the first card
  is below the fold (package rule). Duo folded, on its side and upright: every cutout on its part.
- Update path: tour rows deleted from the app's SQLite with income present, relaunch: no tour, both rows back `true`.
- `.maestro/qa/`: smoke, settings, income, expenses, pro pass; paychecks fails only at the pre-existing "30" step
  (one-time suggestion under the keyboard, same on main per the #397 note; filed paycheck-planner-399).
  `bun test`, tsc, lint pass.

## Not verified
- Android (tab-bar 80 dp and gear rects are estimates; `skip-tour.yaml` path), VoiceOver live, Reduce Motion live
  (both come from the package: `accessibilityViewIsModal`, cross-fade branch), Duo upright in RTL (gear x mirrored?).

## Pitfalls
- Metro on 8082 stopped seeing edits mid-run (the worktree is not watched by watchman); the previous run chased a
  "Duo detection bug" that was only a stale bundle. Grep the served bundle for your edit before debugging.
- `SettingsLinkRow` labels end in ", " plus a chevron glyph: match rows with `"Label.*"`.
