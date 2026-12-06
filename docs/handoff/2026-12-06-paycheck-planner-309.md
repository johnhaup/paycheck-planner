# paycheck-planner-309: What's New highlights + Details, and a switch to turn it off

**Notes are read as folders now** (`src/services/whatsNew.ts`): `require.context("../../ship/release-notes", false, /\.json$/)`
for the highlights and the same on `ship/release-notes/details/` for the details. Non-recursive, so `details/` is never a
version, and `notesByVersion` (in `src/utils/whatsNew.ts`) only takes `./<version>.json` keys as a second guard. This
replaces the static import map: the runner writes notes files without adding import lines, so a new version's notes never
reached the sheet before. `details/.gitkeep` is committed because Metro needs the folder to exist.
`tsconfig.json` types gained `expo/types/metro-require` (`expo-env.d.ts` is gitignored, so `require.context` had no type).

**Sheet** (`app/whats-new.tsx`): highlights as before; when this version has detail lines for this platform, a "Details"
row (primary colour, chevron, `accessibilityState.expanded`) expands in place to the detail bullets in `textSecondary`,
inside `AppFormSection` so they fade in and Done springs down. Local state, so it is collapsed every time the sheet opens.
Same `notesFor` locale fallback and `iOS: `/`Android: ` filtering. Bullet dots and the chevron scale with `fontScale`
(the dot sat above the first line at XXXL before).

**Switch**: `showWhatsNew` in `themeStore`, setting key `whatsNew.enabled` (in `DEVICE_SETTINGS`, never synced), default
on, reset by Erase like the other settings. Row in Help & Feedback after Share (the app has no "Show tips again" row).
`checkWhatsNew` still records the version as seen when off, so turning it back on never shows a missed version.
Strings `settings.showWhatsNew`, `whatsNew.details` in all 45 locales. QA `settings.yaml` scrolls to the switch.

**Verified** on Runner 1 (dev build, iOS 27) with a temporary 3-line `1.2.0.json` and `details/1.2.0.json` (removed;
`1.2.0.json` restored byte for byte): collapsed and expanded in dark, light, Arabic RTL (Android line dropped, `iOS: `
stripped), XXXL; no details file → no Details row; Settings row in dark, light, RTL, XXXL (stacked). Switch off + seen
1.1.0 → no sheet and seen became 1.2.0; on + seen 1.1.0 → sheet (control); on + seen 1.2.0 → no sheet. Maestro
`settings.yaml`, `smoke.yaml` pass. tsc, lint, `bun test` (7 whatsNew tests: details lookup, `details/` skipped, switch).

**Pitfalls**: `runner devapp` reinstalls the app, so its data container (and the sqlite path) changes: seed the DB, then
relaunch with a Maestro `launchApp` (no clearState) instead. A language that flips RTL reloads the app at launch and drops
the sheet's `due` flag; only reachable by editing the DB, not by a real update.
**Not done**: no catalog shot for What's New (it only opens after a version change, which a catalog flow cannot seed);
catalog shots that reach Help & Feedback pick up the new row on their own (not re-run here). Android not checked (no emulator here).
