# paycheck-planner-272 Play listing: feature graphic and promo show the new icon

## What changed
- `ship/screenshots/android/feature-graphic.png` re-rendered (`bun store:play frame`): the #271 pay stub on green.
- `ship/play-promo/en-US/promo.mp4` re-recorded (`bun store:play promo`, store demo APK): the intro and outro poster
  cards carry the new icon. 26.7 s (was 25.2), 1080x1920 H.264 High 30 fps.
- The Play framed sets have no poster frame (the framer only draws `00-poster` for iOS), so phone and tablet frames
  came out pixel-identical (`magick compare` AE 0) and stay at HEAD. `icon-512.png` differed only by resampling
  noise (Linux vs Mac resize) and stays at HEAD (#271's file).

## Play listing (uploaded 2026-12-05, one edit, committed)
- Before: en-US had the old icon and feature graphic; every locale had the old 5-shot phone set (HAU-447), no
  tablet shots, no video.
- Uploaded with a throwaway script modelled on expo-local-ship's `uploadPlayImages` (it only does phone shots):
  icon + feature graphic on en-US, and in every listing language the current 7 phone, 5 seven-inch and 5 ten-inch
  framed shots (`LOCALES=all bun store:play frame` makes the non-en-US sets; they are gitignored). 49 languages;
  `or-IN` has no Play listing. Read back: icon and phone shots match the repo files by sha256; Play stores the
  feature graphic re-encoded (different hash, new icon).
- Not uploaded: the promo video. Play takes only a YouTube URL; uploading to YouTube needs John's account (paycheck-planner-287).

## Launcher icon (emulator `runner`, API 35, Pixel launcher, store demo Release APK)
- Circle (default mask): stub centred, nothing clipped.
- Squircle: this image has no icon-shape overlays. As root,
  `cmd overlay fabricate --target android --name pp272squircle android:string/config_icon_mask 0x03 "<path>"`, then
  `cmd overlay enable com.android.shell:pp272squircle` and a launcher force-stop switches every icon to the mask.
- Themed: `content update --uri content://com.google.android.apps.nexuslauncher.grid_control/icon_themed --bind
  boolean_value:b:true`. Themed icons show on the home screen only, not in the app drawer.

## Verified
- Read the feature graphic, the promo intro/outro frames and a 1 fps contact sheet of the whole promo.
- `bunx tsc --noEmit`, `bun run lint` clean (no code changed).

## Pitfalls
- A Play edit is deleted when any other edit on the app commits ("This Edit has been deleted"); just retry.
- About 1 min per locale sequentially for 17 images; 8 locales in parallel in one edit took ~10 min for all 50.
