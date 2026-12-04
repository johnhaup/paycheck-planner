# paycheck-planner-274: catalog seed taps the Brightline row on screen (2026-12-04)

## What changed and why
- `.maestro/catalog-seed.yaml`, the Brightline step: `scrollUntilVisible` and `tapOn` match
  `[A-Z]{3}, [0-9]+, Brightline Co\..*` `below: "Mark (Rent|Phone) unpaid"`, index 0.
- Since #257 rows scrolled under the pinned header stay in the accessibility tree, so plain index 0
  matched the Dec 4 row under the pills; the tap hit a pill and the list jumped to March.
- `below:` the pills does not work: each pill reports bounds from y=3 to y=182 (much taller than
  drawn), so Maestro still counts the hidden row as below them. The anchor is the Mesa Health bill
  the seed just marked paid: the sample pays only Brightline's Groceries and Car Payment, so a
  "Mark Rent/Phone unpaid" row exists only on that paycheck, and it is on screen after Back.
  The step therefore opens the Brightline paycheck right after that Mesa Health one.
- Later steps (Vacation, one-time Car repair, Back) are on the paycheck screen, not the list;
  the last list step is an assertion, not a tap. No other list taps follow.

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build on Metro 8082, Dark)
- Before: the seed up to the step, hierarchy dump: Dec 4 Brightline row at y 89–169 under the pills;
  with `below:` the pills the tap still took that row (Maestro log), "This paycheck" failed.
- After: `CATALOG_SIMULATOR="Runner 1" METRO_URL=http://127.0.0.1:8082 ./scripts/catalog.sh --seed
  --out /tmp/... 01-paychecks` ran the seed to the end. Paychecks hero then reads
  "Fri, Dec 18 · Brightline Co. is short by $40.00".
- tsc and lint clean.

## Follow-ups / pitfalls
- `01-paychecks.png` came out under the #273 launch overlay (`catalog-open.yaml` waits on text that is
  already under it): filed as paycheck-planner-276.
- `catalog.sh` with `--out` elsewhere exits at `cp ... catalog/index.html` when `catalog/` does not exist.
- Rows under the pinned header can also be reached by VoiceOver; a `below:` on the pills cannot
  scope them out because of the pills' bounds.
