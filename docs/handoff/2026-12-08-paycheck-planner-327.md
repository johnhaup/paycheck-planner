# #327: iPhone Duo screenshot sets in every locale (2026-12-08)

## What changed
- `scripts/duo-screenshots.mjs` (`bun store:screenshots:duo [capture|frame] [locale…]`, no locales = all 50): per
  locale, the folded Maestro run gets `APPLE_LANGUAGES`/`APPLE_LOCALE`/`AMOUNT_TEXT` and the `T_*` texts, and the
  duoctl inner run launches with `-AppleLanguages`/`-AppleLocale` and taps by those same translated texts (card,
  sidebar tab, per check, Close, short banner, Move a bill, Car repair). RTL (ar, he, ur) mirrors the list swipe;
  the sidebar toggle trades places with the gear (511 pt, not the mirror of 44). The pad is the system keyboard (not
  mirrored, decimal key moves: Arabic's bottom row is ١٢٣ . 0 ⌫), so the inner amount scene types 85, not 84.99.
  Raw: en-US in `<screen>/raw` (committed), others in
  `<screen>/raw-locales/<locale>` (gitignored); each framed with its own captions. Landscape stays en-US only.
- `DUO_SIMULATOR` takes a UDID and refuses a name two simulators share.
- `scripts/store-asc-media.mjs duo [locale…]`: uploads the `APP_IPHONE_DUO` set, first five folded then first five
  unfolded images (a set holds ten; the Duo's two screens share it).

## Verified
- tsc, lint pass. Fresh `Duo Runner 1` (iOS 27.1, duoctl v0.2.1 c6ff3e9, dev build on a store-demo Metro):
  `bun store:screenshots:duo de-DE`, `ar-SA`, `en-US` captured and framed, 14 framed images each read. German and
  Arabic UI (RTL, riyal, Hijri months) and captions in both sets; en-US committed again (all unfolded shots now show
  the sidebar layout; HAU-693's "re-capture the rest" is done). Runner 1 unchanged (no app code touched). Duo deleted.
- The other 47 locales are not captured (about 10 min each with Maestro + duoctl): #337 (with the upload).
- One ar-SA run failed in `ship/screenshots.yaml` at "To paycheck" (passed before and after): re-run the failed
  locales the script lists at the end.

## Upload
- Not done. `bun store:asc-media duo` stops at its first step, finding a version open for edits: App Store Connect has
  only 1.2.0, `WAITING_FOR_REVIEW` (read 2026-12-08), which refuses media changes. Run it when the next version exists.

## Pitfalls
- Another job's Duo was also named `Duo Runner 1`; the name lookup picked it, and the first run folded and rotated it
  before Maestro failed there. Pass the UDID.
- Unfolded paycheck summary squeezes payee and date when "Mark all paid" is long (German): filed as #336. Fix it
  before the all-locale capture, or those locales' `02-detail` ship broken words.
