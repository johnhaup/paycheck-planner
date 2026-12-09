# #339: App Store shots in all 50 locales and previews uploaded to 1.3.0 (2026-12-08)

## What changed
- `ship/previews/{fr-FR,es-ES}/paychecks.mp4` re-recorded after #340 (`LOCALE=<l> bun store:previews paychecks`,
  Runner 1 dev build, store-demo Metro on 8150): the pay date detail title now reads "Date de paie" /
  "Fecha de cobro" in full next to the shorter Mark all paid pill. No code changed.
- App Store Connect, version 1.3.0 (`DEVELOPER_REJECTED`, editable): `bun store:asc-media previews` uploaded
  2 previews each to en-US, de-DE, es-ES, fr-FR, ja, ko, pt-BR.
- Shots: `bun store:screenshots:locales` (all 50), `bun store:screenshots:sizes`, `bun store:asc-media shots`.
  Status of that run: see "Verified".

## Verified
- Frames at 11 s and 14 s of both new videos read: full title, captions in the language, € amounts.
- `bun store:audit ios` after the preview upload: `previews IPHONE_67:2` in the seven locales above.

## Not done
- The version was not submitted for review (the release goes out after the media tickets 339, 346, 279).
- iPhone Duo sets are #346.

## Pitfalls
- Framed per-locale shots are gitignored; capture and upload must run in the same job on the same machine.
