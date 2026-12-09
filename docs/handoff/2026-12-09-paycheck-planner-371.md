# #371: the last locales' 6.9" + 6.5" App Store shots uploaded to 1.3.0 (2026-12-09)

## What changed
- No app code. App Store Connect, version 1.3.0 (`DEVELOPER_REJECTED`, editable): captured, framed, cropped to 6.5"
  and uploaded the locales whose audit lacked `APP_IPHONE_65:8`, one at a time.
- At the start the audit showed sl-SI already done (#357's last loop reached it), so the to-do list was 10:
  sv ta-IN te-IN th tr uk ur-PK vi zh-Hans zh-Hant.
- Loop: #357's `/tmp/pp357b/run.sh` with this worktree, `Runner 1` and store-demo Metro on 8171
  (`EXPO_PUBLIC_STORE_DEMO=1 bunx expo start --dev-client --port 8171`). Per locale: `store:screenshots:locales l`,
  check 8 framed files, magick crop into `framed-6.5/l`, `store:asc-media shots l` with one retry after 10 s.

## Captured and uploaded in this run
- sv 14:42, ta-IN 14:50, te-IN 14:58, th 15:06, tr 15:13, uk 15:21, ur-PK 15:29, vi 15:36, zh-Hans 15:44, zh-Hant 15:52
  (times are when each locale's upload finished). About 8 minutes per locale.
- 401 retries: none. Failures: none.

## Verified
- `bun store:audit ios` after the loop: all 50 locales `APP_IPHONE_67:8` and `APP_IPHONE_65:8`, no set over 8
  (17 Duo sets, all 10), version still `DEVELOPER_REJECTED`.
- Read framed shots: sv 6.5" 01 and 6.9" 04 (Swedish captions and UI, kr, 9:41, demo data, 1284×2778 /
  1320×2868), ta-IN 02 (Tamil, ₹), ur-PK 6.5" 03 (Urdu, RTL layout, Rs), zh-Hant 01 (Traditional Chinese;
  "$" is right: zh-TW formats TWD as `$4,527.16`).

## Not done
- The version was not submitted for review; only images were uploaded.
- Duo sets (`APP_IPHONE_DUO`) still exist only for the locales that had them before; not part of this ticket.

## Pitfalls
- The to-do list comes from the audit, so the loop is safe to re-run; it skips locales that already have 8 + 8.
