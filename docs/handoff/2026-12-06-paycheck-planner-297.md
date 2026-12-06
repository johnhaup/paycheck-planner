# paycheck-planner-297 Google Play listing ready for production

## What changed and why
- Play short description: expo-local-ship's `pushPlayMetadata` fills it from the 30-character App Store subtitle.
  Each listing now has its own `playShortDescription` (ship.config.json for en-US, `ship/listing/<locale>.json`),
  pushed by `bun store:play-listing` (`scripts/play-listing.mjs`: swaps it in as the subtitle, refuses a locale
  without one or over 80 characters). The App Store push ignores the field.
  Old en-US: "Bill tracker for every payday". New: "Paycheck budget planner: see which bills each payday covers
  and what's left over" (80). Latin-script locales 68 to 80 characters; ja/ko/zh shorter (dense scripts).
- Full description, all 49 locales: the first 500 characters had what it does and the first bullets, but not
  the pay schedules, free, or no account / no bank connection (the difference from bank-linked budget apps).
  One sentence carrying those is appended to the second paragraph everywhere, from each locale's own wording.
  This text is shared with the App Store; it goes there on the next `store:metadata`.
- `googlePlay.contactEmail` in ship.config.json, like the other apps (Play already had the same email).
- Play screenshots: the uploaded set matched the repo files, but the raws dated from 2026-11-22 (Roboto, before
  Manrope #219 and the later Paychecks changes). Recaptured with `bun store:play phone|tablets` on the store demo
  APK (2026-12-06), `LOCALES=all bun store:play frame`, uploaded to all 49 Play languages in one edit (7 phone,
  5 seven-inch, 5 ten-inch each; icon and feature graphic unchanged, they already carry the pay stub).

## Verified
- Play Developer API read-back after both pushes: 49 languages, every short line and added sentence as in the
  repo, every screenshot's sha256 equal to the local framed file, en-US icon 1 + feature graphic 1, no
  iOS/iPhone/iPad/iCloud/App Store/TestFlight in any title or description. `or-IN` has no Play language.
- Contact sheets of the phone and tablet sets read (Manrope, current Paychecks header, Android outline), plus
  ar-SA, ja and de-DE frames. 7" names cut short are the known 600 dp issue (HAU-720).
- No release, track or review touched.
- `bunx tsc --noEmit`, `bun run lint`.

## Pitfalls
- `credentials/` in .gitignore does not match a `credentials` symlink: link the key folder for a push, then
  delete the link before committing.
- "This Edit has been deleted" mid-upload: another edit on the app committed. Nothing is lost; rerun.
- expo-local-ship's `uploadPlayImages` uploads phone shots only; tablets need a script of your own (#272 too).

## Follow-ups
- expo-local-ship could read `playShortDescription` itself; other apps' Play short lines are their subtitles.
