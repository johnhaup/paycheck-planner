# #329: App Store previews in six locales; per-locale shots spot-checked (2026-12-08)

## What changed
- `ship/previews/<locale>/{paychecks,bills}.mp4` for fr-FR, es-ES, pt-BR, ja, ko (de-DE came with #325), made with
  `LOCALE=<locale> bun store:previews` on Runner 1 (dev build, store-demo Metro on 8097). No code changed.

## Verified
- Every video: 886 × 1920, H.264 30 fps, silent AAC, 21.2 to 25.3 s. Frame strips read for all five: app UI and
  captions in the locale's language and currency (€, R$, ¥, ₩), no clipped captions.
- `bun store:screenshots:locales ar-SA ja hi th zh-Hant` (capture + frame): 7 shots each, framed images read.
  ar-SA RTL with Arabic digits, ja, hi (matras intact), th (stacked vowels intact), zh-Hant (zh_TW): app UI and
  captions in that language, no fallback glyphs or clipped glyphs.

## Not done: upload, and the 45 other locales' shots
- `bun store:audit ios` on 2026-12-08: the only version is 1.2.0, `WAITING_FOR_REVIEW`; `store:asc-media` needs a
  version in an editable state (`PREPARE_FOR_SUBMISSION` etc.), so nothing could be uploaded. Waits on Apple's
  review of 1.2.0, then the next version being created. Filed as #339 (capture of all 50 locales,
  `store:screenshots:sizes`, `store:asc-media shots` and `previews`, audit).
- Framed per-locale shots are gitignored (#325), so the capture must run on the machine that uploads.

## Pitfalls
- The pay date detail's header title truncates next to a long "Mark all paid" pill: fr-FR "Date de…", es-ES
  "Fecha de…", th "วันจ่าย…". Shows in `02-detail` and the paychecks preview. Filed as #340; re-capture after.
- A frame strip sampled mid crossfade between two captions looks like the caption overlaps the tab bar; check a
  frame inside the caption's window before calling it a bug.
