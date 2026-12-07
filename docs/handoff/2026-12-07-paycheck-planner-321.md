# #321 Catalog open: launch-overlay wait timed out once

## Finding: the overlay is only slow; it does not stay behind after the fade
Measured on `Runner 1` (iPhone, iOS 27), Debug build on Metro, 2026-12-07. Temporary `fetch` pings
from `LaunchAnimation` (ready, fade start, fade end, unmount) to a local listener, against the
timestamps in Maestro's `commands.json`. 5 runs:

| | min | max |
|---|---|---|
| `ready` → fade starts (designed 1.36 s) | 2.6 s | 2.6 s |
| fade start → fade end (designed 0.62 s) | 0.84 s | 1.70 s |
| fade end → overlay unmounted | 0.06 s | 0.42 s |
| unmounted → Maestro sees `notVisible` | 0.9 s | 2.5 s |
| the `notVisible: launch-overlay` step overall | 3.9 s | 5.9 s |

The unmount follows the fade end within one JS round trip (`scheduleOnRN` → `setDone` → commit),
so `LaunchAnimation` needs no change. In Debug the animation runs about 2x its designed length and
Maestro's hierarchy polls add up to 2.5 s, so a loaded MacBook Air at 2.5x that time goes past 15 s.
The hierarchy saved at the original failure had no overlay, which fits an unmount just after the timeout.

## Change
- `.maestro/steps/catalog-open.yaml` and `.maestro/catalog-seed.yaml`: the launch-overlay wait goes
  from 15 s to 30 s. Nothing in the app changed.

## Verified
- catalog-open as it was: 5/5 pass (overlay step 3.9–4.7 s); with instrumentation 5/5 (4.4–5.9 s);
  with the 30 s timeout 5/5 (3.9–5.8 s). `tsc` and lint clean.

## Pitfalls
- `scheduleOnRN(console.log, …)` from a worklet throws ("Locally defined function passed to
  scheduleOnRN") and leaves the overlay on screen for good. Use a module-level function.
- JS `console.log` does not reach `simctl log stream` on this dev build; to time JS events,
  `fetch` a listener on 127.0.0.1 (the simulator shares the Mac's loopback).
- catalog-seed fails at "Remind me" for a different reason (a position tap lands on the wrong row): #320.
