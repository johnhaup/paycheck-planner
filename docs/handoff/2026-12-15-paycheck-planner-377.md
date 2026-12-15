# #377 More apps: read the list from app-kit, delete the local copy

**What changed.** `@johnhaup/app-kit` added at `v0.3.4` (`git+ssh`, as Plate Weight pins it; the `github:`
form 404s here because the repo is private and bun fetches that form as an unauthenticated tarball).
`src/components/settings/SettingsMoreApps.tsx` takes its rows from
`moreApps({ exclude: "paycheck-planner", locale: language })` (memoised on the app language from `useLocale`)
and opens a row with `openMoreApp(app)`. The row design (icon, name, line, chevron, highlight) is unchanged; the
section still renders nothing when the list is empty. Same swap as Plate Weight (plate-weight#259).
Deleted: `src/constants/moreApps.ts`, `assets/images/more-apps/`, `openStorePage` in `src/utils/links.ts` (no
other caller) and the `moreApps.*` block (4 app lines) in all 45 locales. `settings.moreApps`, the section
title, stays. `docs/AGENT_CONTEXT.md`: the "Version 1.1.0, never released" line now says 1.3.0 is live since
2026-12-15 and `main` is 1.4.0.

**What the user sees (app-kit's flags at v0.3.4).** iOS: Sonic Stream, Sonic Casts, Plate Weight, Apron.
Android: Sonic Stream, Plate Weight, Gym Notebook. The lines come in the package's languages, English otherwise.

**Verified (iOS, Runner 1, dev build on Metro).** Scratch Maestro flow: Settings → bottom shows MORE APPS with
the four iOS rows (icon, line, chevron), no Paycheck Planner row, in Dark and in Light. Tapping Plate Weight
leaves the app; the simulator has no App Store, so Safari gets the `itms-apps://` link (same as before).
List forced empty for one run (reverted): About ends at Terms of use, no header. `tsc` and lint clean.

**Left.** Android emulator: the three rows and a tap opening Play. No Maestro flow references More apps.

**Pitfall.** The app keeps its own Appearance (fresh install is Dark): `simctl ui appearance` does not switch
it; tap Light in Settings.
