# paycheck-planner-278 App Store poster frames show the new icon

## What changed
- `ship/screenshots/framed/en-US/00-poster.png` (1320x2868) and `framed-6.5/en-US/00-poster.png` (1284x2778)
  reframed from the existing raws (`bun store:screenshots:frame`, then `bun store:screenshots:sizes`): the poster's
  icon is the #271 pay stub on green. All 50 caption locales were framed locally (gitignored, made on demand).
- The seven scene images came out with ~12 pixels of encoder noise and no visible change, so they were left at HEAD.
- Duo sets have no poster (see `ship/screenshots/duo/README.md`); nothing to do there.
- `ship/previews/*.mp4`: read at 1 fps start to end. Both start on the Paychecks tab after setup off camera and never
  show the launch screen or the icon, so they were not re-recorded.

## App Store Connect (read only, 2026-12-04)
- The app has one version, 1.2.0, WAITING_FOR_REVIEW, with the older 6-image set (APP_IPHONE_67) in all 50 locales.
  No editable next version exists, so nothing was uploaded. Do not run `store:screenshots:upload` while 1.2.0 is in
  review: fastlane's deliver counts WAITING_FOR_REVIEW as an edit state and would target 1.2.0.
- Header: `ship/header/header-5244x2950.png` is the #271 image, but the one placed on 1.2.0 (library image
  `6825905363-header-5244x2950.png`, uploaded 2026-12-04 00:23 UTC) is the OLD calendar header. expo-local-ship's
  `placeHeader` reuses a library image by file name and skips slots already filled, so `store:review` would keep the
  old banner on the next version. Filed as a ticket together with the upload.

## Verified
- Read both en-US posters at full size and a montage of ar-SA, ja, de-DE and hi (6.5"); `magick identify` sizes;
  `magick compare` against HEAD. `bunx tsc --noEmit` and `bun run lint` clean (no code changed, no simulator run).

## Pitfall
- Asset-library images are matched by file name only: a regenerated file under the same name is never re-uploaded.
