# New app icon: a slanted pay stub on green

Asked for by John in an interactive session (no ticket). Branch `icon-pay-stub`. He found the old
icon (small calendar on a dark field) weak and wanted colour to every edge with one thing in the
middle; he picked the pay stub ("S1") out of four rounds of options.

## What changed
- `assets/source/icon.svg` is the new art; `assets/icon.png` (1024, no alpha) is rendered from it.
- Android adaptive icon: `assets/source/android-icon-{foreground,background,monochrome}.svg` and
  their PNGs. The three PNGs were still Expo's template placeholders (blue chevron on a pale grid),
  so Android showed the template icon until now. Foreground is the stub at 0.66 scale so it stays
  inside the adaptive safe zone; monochrome is the stub's silhouette with the details knocked out.
  `app.json` `adaptiveIcon.backgroundColor` is #26DE81 (was the template's #E6F4FE).
- `assets/favicon.png`, `ship/screenshots/android/icon-512.png` (Play listing icon) and
  `ship/header/header-5244x2950.png` (`expo-local-ship/scripts/store-header.sh`, same arguments as
  the 2026-12-03 run) are regenerated from the new icon.

## How to re-render
`resvg -w <size> assets/source/<name>.svg <out>.png` on a Mac: the "$" is live text in Arial Rounded
MT Bold, which macOS ships. Sizes: icon 1024 (then flatten, no alpha), foreground and background
512, monochrome 432, favicon 48 and Play icon 512 resized from `icon.png`.

## Not changed, on purpose
- `assets/splash-icon.png`, `assets/source/splash-icon.svg` and `LaunchAnimation.tsx` still draw the
  calendar mark and its tear. The launch screen and the icon no longer match; John decides whether
  the launch animation moves to the pay stub.
- `ship/screenshots/android/feature-graphic.png`, the poster frames and the Play promo intro still
  carry the old icon; they are made by `store:play` on the Linux worker (ticket filed).

## Verified
- Looked at the rendered icon, the adaptive layers composited under a circle mask, the monochrome
  layer and the header. No JS changed, so no type check, lint or simulator run.

## Not verified
- The icon on a device or simulator home screen, on either platform; Android themed icon.
