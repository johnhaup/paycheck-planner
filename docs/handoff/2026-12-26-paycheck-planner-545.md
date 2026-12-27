# Preserve income precision when editing under JPY

The income form passes its stored pay to the amount parser. If the field matches
the locale-formatted prefill, the parser returns the stored number exactly.
New and changed amounts still go through currency precision validation.

## Verified

- Typecheck, lint and all 288 unit tests pass. The regression covers unchanged
  480.25 with dot and comma separators, changed and new fractional JPY inputs,
  and a valid whole-yen edit.
- Runner 1 (iOS 27.0, Debug on Metro, targeted Maestro flow). Dark [Welcome](545/empty-dark.png)
  and [empty income form](545/empty-income-form-dark.png) showed the first-run controls.
- Under JPY, Update income source closed the sheet and the Dark [Income list](545/renamed-jpy-dark.png)
  showed Library Payroll Main at ¥480 per check.
- After a cold relaunch the edit field still held 480.25. Entering 480.5 under JPY
  produced the [field error in Light](545/invalid-jpy-light.png).
- Switching to USD showed [Library Payroll Main at $480.25 per check in Light](545/restored-usd-light.png).

The full Maestro suite and Android were outside the targeted simulator run.
Existing income form inline props are tracked in #546.
