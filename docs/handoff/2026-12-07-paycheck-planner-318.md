# #318 Paychecks month pill: rests on a whole month, glides straight to a tapped one

John (TestFlight, 2026-12-07): the pill could stop between two months, and a tap on a far month visibly
ticked through every month in between.

## Cause

The pill, the bar colours and the chart's sideways scroll all followed `monthProgress`, a fractional
month derived from the list offset: each month's title slid it over its last 48 pt (`MONTH_SLIDE`). A
list that stopped inside that window left the pill between two months, and a tapped glide moved it
in steps, one quick slide per title passing under the pills.

## Change (`src/hooks/usePaycheckScroll.ts`)

- `topMonth` (derived, whole month at the top) replaces the fractional derivation; the header's text
  follows it as before (`PaychecksHeader`).
- `monthProgress` is now a shared value that only animates to whole months: a tapped glide sets it
  `withTiming(month)` with the glide's own duration and easing, so it lands with the list; otherwise a
  reaction moves it to `topMonth` with `TIMING.move`, or sets it outright while the list is hidden or
  held at its opening row. The chart (`MonthBarChart`) is unchanged and follows it.

## Verified

tsc and lint clean. Dev build from mbp-1tb on the Air's `Paycheck Planner Dev` sim against worktree
Metro: after a collapse, a tap on Jun (6 months on), a tap back to Mar and two short drags, the pill
rests on a whole month each time. The `simctl recordVideo` capture froze after launch, so the tap's
motion itself was not filmed; John checks the feel in TestFlight.

## Pitfall

Maestro `tapOn: "June.*"` matched the gear button; tap month pills by point.
