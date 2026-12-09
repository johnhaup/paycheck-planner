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
- Run 1-2: 46 to do (all but en-US, ar-SA, bn-BD, ca); cs..kn-IN uploaded. Run 3 started at ko (25 left).
- Run 3 found 19 locales' `APP_IPHONE_67` sets holding 16 shots (ar-SA's Duo set 20): the current 8 plus 8
  stale ones `replaceSet` never listed, so never deleted (probably hidden while the agreement had lapsed). The
  current ones have ids like `xxxxxxxx-6db0-8cd3-…` (en-US's checksum matched the local framed file); the stale
  ones plain UUIDs. Deleted the stale ones with a one-off script; every set is now 8 (Duo 10).

## Verified
- cs framed 01-paychecks, 05-amount and 6.5" 02-detail read: Czech captions and UI, Kč amounts, 9:41 status
  bar, demo data; 6.5" is 1284×2778, 6.9" 1320×2868.
- `bun store:audit ios` (see Progress).

## Not done
- The version was not submitted for review; only images were uploaded.

## Pitfalls
- The audit's per-set counts are the check: a set over 8 (Duo 10) means stale shots survived a replace.
- The loop script lives outside the worktree (`/tmp/pp357/run.sh`); when the runner recreated the worktree
  mid-loop every later locale failed with `Script not found`. Re-run the loop at the start of each run.
- Capture prints "7 shots": seven raw scenes plus the generated `00-poster` make the 8 framed images.
- Framing prints dozens of `magick: ParseError missing >` warnings; harmless, the images are fine.
- The pay date detail title truncates in Czech ("Den výp…") next to the Mark all paid pill, as fr/es did
  before #340. Shots were taken as the app is; a fix would be its own ticket.
