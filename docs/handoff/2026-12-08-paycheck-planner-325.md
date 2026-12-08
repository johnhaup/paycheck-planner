# #325: Launch week, both stores at parity in every locale (2026-12-08)

## What changed
- `scripts/store-audit.mjs` (`bun store:audit [ios|android]`): reads App Store Connect (app info + version
  localizations, screenshot/preview set counts) and Google Play (listings, track release notes; the edit is
  deleted, never committed) and prints every field that differs from the repo. Read-only.
- Store flows (`ship/screenshots*.yaml`, `ship/previews/*.yaml`, `ship/play-promo/*.yaml`) match `T_*` variables
  instead of English text. `scripts/store-strings.mjs` builds them from a locale's strings; the flows' `env:` keep
  the English defaults. The store demo names (Emergency fund, Vacation, Car repair) are translated (`demo.*`).
- `bun store:screenshots:locales [capture|frame] [locale…]`: per-locale capture with `-AppleLanguages`/`-AppleLocale`,
  then framing with that locale's captions. `bun store:previews` takes `LOCALE=`. `bun store:asc-media shots|previews`
  uploads one locale's sets to the editable App Store version.
- Release notes 1.2.0 split into highlights (3 lines, `ship/release-notes/1.2.0.json`) and details
  (`details/1.2.0.json`), same lines and order in all 50 locales, `iOS:`/`Android:` tags in Latin letters.
- Removed `releaseNotes` (the 1.1 text) from `ship.config.json` and every `ship/listing` file: `store:metadata`
  pushed it as What's New. Release notes come only from `ship/release-notes/`.
- `ship/previews/de-DE/*.mp4`: the App Store previews with the app in German.

## Store state on 2026-12-08 (`bun store:audit`)
- App Store: name, subtitle, description, keywords, promo text, URLs match in all 50 locales. 1.2.0 is the first
  version (no What's New) and Waiting for Review, so media is locked: 6 en-US-UI shots per locale, no previews.
- Play: title, short and full description match in all 48 Play languages (Odia is not a Play language). The three
  1.2.0 releases (production, alpha, internal; all completed) carry John's "Welcome to Paycheck Planner on Android"
  launch notes, not the repo's; left alone because changing them edits the live production release.
- Site: "Coming soon" with no badges, a Lorem ipsum `story` field; support/privacy URLs are right.

## Verified
- `tsc` and lint pass. `store:screenshots:locales` for de-DE and ar-SA on Runner 1 (dev build, store-demo Metro):
  7 shots each, UI fully in German / Arabic RTL. ar_SA gives riyal and Hijri dates (the region's real format).

## Follow-ups (filed as tickets)
- iOS: all-locale capture + upload once the next App Store version is open; previews for fr-FR, es-ES, pt-BR, ja, ko.
- Android (Linux): per-locale Play phone/tablet/foldable shots and the six localized Play promo videos.
- Site: store badges, drop the placeholder story.

## Pitfalls
- The framer prints `magick: ParseError missing >` per image; the output is fine.
- `framed/<locale>` and `raw-locales/` are gitignored except en-US: per-locale shots are build artifacts, not commits.
