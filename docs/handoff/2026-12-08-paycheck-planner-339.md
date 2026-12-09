# #339: App Store shots in all 50 locales and previews uploaded to 1.3.0 (2026-12-08)

## What changed
- `ship/previews/{fr-FR,es-ES}/paychecks.mp4` re-recorded after #340 (`LOCALE=<l> bun store:previews paychecks`,
  Runner 1 dev build, store-demo Metro on 8150): the pay date detail title now reads "Date de paie" /
  "Fecha de cobro" in full next to the shorter Mark all paid pill. No code changed.
- App Store Connect, version 1.3.0 (`DEVELOPER_REJECTED`, editable): `bun store:asc-media previews` uploaded
  2 previews each to en-US, de-DE, es-ES, fr-FR, ja, ko, pt-BR.
- Shots, run 2: re-captured en-US (`ship/screenshots/framed{,-6.5}/en-US`, `raw/` updated) and uploaded the
  6.9" + 6.5" sets locale by locale, each right after its capture, so a run that hits its cap keeps what it
  uploaded. Per locale `l`: `bun store:screenshots:locales l`, then the magick line of
  `scripts/store-screenshot-sizes.mjs` on `framed/l` only (the script itself rebuilds every locale), then
  `bun store:asc-media shots l` (retry: one call gave a transient 401).

## Resuming (follow-up #357)
- Uploaded in run 2: en-US, ar-SA, bn-BD, ca. The other 46 are #357.
- Before this ticket no locale had an `APP_IPHONE_65` set, so in `bun store:audit ios` a locale with
  `APP_IPHONE_65:8` is done; capture and upload only the ones without it.
- One locale takes about 8 min on Runner 1 (not 4), so all 50 is about 6½ h.

## Verified
- Frames at 11 s and 14 s of both new videos read: full title, captions in the language, € amounts.
- `bun store:audit ios` after the preview upload: `previews IPHONE_67:2` in the seven locales above.
- en-US framed `02-detail` read: full "Pay date" title, caption, 9:41 status bar, demo data.

## Not done
- The version was not submitted for review (the release goes out after the media tickets 339, 346, 279).
- iPhone Duo sets are #346 (another worktree uploads them; they show as `APP_IPHONE_DUO` in the audit).

## Pitfalls
- Framed per-locale shots are gitignored; capture and upload must run in the same job on the same machine.
