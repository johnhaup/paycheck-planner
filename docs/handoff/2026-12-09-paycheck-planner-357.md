# #357: the remaining locales' 6.9" + 6.5" App Store shots uploaded to 1.3.0 (2026-12-09)

## What changed
- No app code. App Store Connect, version 1.3.0 (`DEVELOPER_REJECTED`, editable): re-captured, framed, cropped
  to 6.5" and uploaded, one locale at a time, every locale whose audit lacked `APP_IPHONE_65:8`.
- Loop used (Runner 1 dev build, store-demo Metro `EXPO_PUBLIC_STORE_DEMO=1 bunx expo start --dev-client
  --port 8150`), per locale `l`: `UDID=… METRO_URL=http://127.0.0.1:8150 bun store:screenshots:locales l`,
  check `framed/l` has 8 pngs, the magick line of `scripts/store-screenshot-sizes.mjs` on `framed/l` only into
  `framed-6.5/l`, then `bun store:asc-media shots l` (one retry). The to-do list comes from the audit, so a
  re-run picks up where the last one stopped.

## Progress
- Started with 46 to do (all but en-US, ar-SA, bn-BD, ca). Status at the end of this run: see below.

## Verified
- cs framed 01-paychecks, 05-amount and 6.5" 02-detail read: Czech captions and UI, Kč amounts, 9:41 status
  bar, demo data; 6.5" is 1284×2778, 6.9" 1320×2868.
- `bun store:audit ios` (see Progress).

## Not done
- The version was not submitted for review; only images were uploaded.

## Pitfalls
- Capture prints "7 shots": seven raw scenes plus the generated `00-poster` make the 8 framed images.
- Framing prints dozens of `magick: ParseError missing >` warnings; harmless, the images are fine.
- The pay date detail title truncates in Czech ("Den výp…") next to the Mark all paid pill, as fr/es did
  before #340. Shots were taken as the app is; a fix would be its own ticket.
