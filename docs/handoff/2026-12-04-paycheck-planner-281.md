# paycheck-planner-281: catalog 04 and 16 pass after the seed (2026-12-04)

## What changed and why
- `04-paychecks-month-ahead`: the chart tap always worked (index 2 is March; "December (this month)"
  does not match the pattern). "Go to this month" can no longer show after it: the icon lives in the
  hero, and since #257 (decided with John 2026-12-01) a tapped month lands collapsed and the hero
  comes back only at the top of the list, which is this month. The flow now waits for the selected
  month pill and its "<Month> paychecks" section title. The shot is March's rows under the pills,
  with Mar selected and Dec marked as this month. No app change: the behaviour is by design.
- `16-move-bill` and `13-pay-date-short`: both opened the first Brightline row (Dec 4), which the seed
  does not leave short, so 16 found no "Move a bill" and 13 passed with the wrong paycheck in its shot.
  Both now tap the hero's "… is short by …" line, wait for the Brightline row with a negative
  "left", and open that one (Dec 18, -$40.00).

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build on Metro 8082, Dark)
- Before: `catalog.sh --seed` 04 and 16 FAIL; 13's shot was Dec 4, $733.00 left.
- After: 04, 13 and 16 pass; shots read: 04 March list under pills, 13 Dec 18 with -$40.00 and
  Short by / Move a bill, 16 the Move a bill sheet "Short by $40.00 on Fri, Dec 18".
- Full `CATALOG_SIMULATOR="Runner 1" catalog.sh --seed --out /tmp/...`: all 35 flows ok, 43 shots;
  04 and 16 from that run read again.
- tsc and lint clean.

## Pitfall
- In Maestro, `index` applies after the other selectors: `selected: true` plus `index: 2` finds
  nothing when only one element is selected.
- Any catalog step that taps "the first Brightline row" gets Dec 4, not the seed's short paycheck.
