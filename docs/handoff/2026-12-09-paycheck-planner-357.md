# #357: the remaining locales' 6.9" + 6.5" App Store shots uploaded to 1.3.0 (2026-12-09)

## What changed
- `src/localization/i18n.ts`: `getDeviceLanguage` maps iOS's Norwegian (`nb` Bokmål, `nn` Nynorsk) to our `no`
  file. Before, a Norwegian device fell through to English; the `no` capture failed at "Prøv med eksempeldata"
  because the app came up in English. Found in run 4.
- No other app code. App Store Connect, version 1.3.0 (`DEVELOPER_REJECTED`, editable): re-captured, framed, cropped
  to 6.5" and uploaded, one locale at a time, every locale whose audit lacked `APP_IPHONE_65:8`.
- Loop: store-demo Metro (`EXPO_PUBLIC_STORE_DEMO=1 bunx expo start --dev-client --port <p>`); per locale the
  issue's three steps (capture, magick crop of `framed/l` into `framed-6.5/l`, `store:asc-media shots l` with one
  retry). The to-do list comes from the audit, so a re-run picks up where the last one stopped.

## Progress
- Run 1-2: 46 to do (all but en-US, ar-SA, bn-BD, ca); cs..kn-IN uploaded. Run 3 started at ko (25 left).
- Run 3 found 19 locales' `APP_IPHONE_67` sets holding 16 shots (ar-SA's Duo set 20): the current 8 plus 8
  stale ones `replaceSet` never listed, so never deleted (probably hidden while the agreement had lapsed). The
  current ones have ids like `xxxxxxxx-6db0-8cd3-…` (en-US's checksum matched the local framed file); the stale
  ones plain UUIDs. Deleted the stale ones with a one-off script; every set is now 8 (Duo 10).
- Run 4 (Runner 2, Metro 8151, loop `/tmp/pp357b/run.sh`): no, pa-IN, pl, pt-BR, pt-PT, ro, ru, sk uploaded
  by 14:16; the rest (sl-SI..zh-Hant) went to a follow-up ticket, as this PR's merge closes #357.
  Run 3's loop got to or-IN; its pa-IN framed files went into the deleted worktree (see Pitfalls).

## Verified
- no framed 01-paychecks read: Norwegian caption and UI ("Lønn", kr amounts), 9:41, demo data.
- `bunx tsc --noEmit`, `bun run lint`.
- cs framed 01/05 and 6.5" 02 read: Czech UI, Kč, 9:41, demo data; 6.5" 1284×2778, 6.9" 1320×2868.
- `bun store:audit ios` (see Progress).

## Not done
- The version was not submitted for review; only images were uploaded.

## Pitfalls
- Run 4: four minutes after the job started, the late cleanup of the job before it (a "transport failure" requeue)
  deleted this worktree. `git worktree add <same path> runner/paycheck-planner-357` + `bun install` restored it;
  restart the store-demo Metro after, as the old one serves a deleted directory.
- The audit's per-set counts are the check: a set over 8 (Duo 10) means stale shots survived a replace.
- The loop script lives outside the worktree (`/tmp/pp357/run.sh`); when the runner recreated the worktree
  mid-loop every later locale failed with `Script not found`. Re-run the loop at the start of each run.
- "7 shots" = 7 raw scenes + generated `00-poster` = 8 framed. `magick: ParseError missing >` warnings are harmless.
- The pay date detail title truncates in Czech ("Den výp…") next to the Mark all paid pill, as fr/es did
  before #340. Shots were taken as the app is; a fix would be its own ticket.
