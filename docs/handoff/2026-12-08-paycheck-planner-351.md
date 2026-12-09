# #351: dates are always Gregorian (ar-SA showed Hijri months) (2026-12-08)

## What changed
- `src/utils/dates.ts`: every formatter adds `ca-gregory` to the locale tag (`ar-SA-u-ca-gregory`,
  `ar-u-ca-gregory-nu-latn`). ar-SA defaults to the Umm al-Qura calendar and th-TH to the Buddhist era, but
  paychecks are grouped by Gregorian month, so the chart showed two bars named رجب and years like 2569.
  Digits still follow the locale (Arabic-Indic in ar-SA).
- `src/utils/dates.test.ts`: ar-SA months and year, th-TH year, a tag with an existing `-u-` extension.

## Pitfall
- Hermes on iOS ignores the `calendar` option of `Intl.DateTimeFormat` (tried first: still رجب). The calendar
  must go on the tag as a Unicode extension. Bun/JSC honours both, so the unit test cannot catch this.

## Verified (Runner 1, iPhone 17 Pro, iOS 27, dev build on Metro, sample data, 2026-12-08)
- `-AppleLanguages (ar) -AppleLocale ar_SA`: bars ديسمبر / يناير, hero "ديسمبر · المتبقي", header
  "رواتب ديسمبر", Brightline tile ديسمبر ١١; pay date detail "الجمعة، ١١ ديسمبر"; Move a bill chips
  ١٥ ديسمبر … ٥ فبراير; Income form first pay date "جمعة، ١١ ديسمبر، ٢٠٢٦".
- th / th_TH: Income form first pay date "ศุกร์ 11 ธ.ค. 2026" (was Buddhist era).
- en-US, de-DE, ja-JP and ar on en_US: Paychecks screenshots pixel-identical before and after the change.
- `bun test` (74 pass), `bunx tsc --noEmit`, `bun run lint`.

## Not verified / follow-ups
- 12-month view and Past paychecks (Pro) not opened; they use the same `formatMonthLong(…, true)` formatter.
- The native iOS date picker (`app/date-picker.tsx`) follows the system calendar, so in ar-SA it still shows
  Hijri; it is iOS's own control and left as is.
- Android not checked (Hermes Android takes the same tag extension through ICU).
