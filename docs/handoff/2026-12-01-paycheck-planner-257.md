# paycheck-planner-257: Paychecks header out of the scroll content, motion on the UI thread (2026-12-01)

## What changed and why
- Rewrite of the mechanism, not a patch (design decided with John 2026-12-01, in the issue). The screen is split:
  `app/(tabs)/(paychecks)/index.tsx` (data, opening, tab return), `src/hooks/usePaycheckScroll.ts` (the scroll
  model), `src/components/paychecks/PaychecksHeader.tsx`, `PaychecksList.tsx`. `PinnedHeader.tsx`,
  `stickyHeaderIndices`, the jump fade, `attemptJump` and its retry timers, the `collapse` accumulator,
  `finishCollapse`, the reflow timer and the chart's `useEffect` scrolls are gone.
- The header is an absolute sibling drawn over the list; the list's content starts with an animated spacer the
  header's height. Header `translateY = max(-y, pinTop - collapseDistance)`, `collapse = (y + pinTop) / distance`:
  pure functions of the offset. Non-interactive parts are `pointerEvents="none"`, so a drag on the hero scrolls the
  list underneath; the chart, Today, the short line take their taps.
- `monthProgress` (derived): the month whose first row reached the header's bottom edge, plus the next month's
  title passing under the pills (last 48 pt). Chart pill x, bar colours/pill fills and the chart's horizontal
  `scrollTo` (selected month centred, clamped) all derive from it on the UI thread.
- App-run scrolls (tap a month/pill, Today, short line, the #196 settle) are one worklet `withTiming` on `glideY`,
  applied per frame with `scrollTo(ref, 0, y, false)`; 300-600 ms by distance, `ReduceMotion.System`. Picked over
  UIKit's `animated: true` because a drag cancels it in `onBeginDrag` and the header follows in the same frame.
- Opening (launch, new dataset, tab return): `open(key)` anchors the list at a row; every scroll event and layout
  change re-applies it until the first drag, and the list is shown once it is there. No timers. Row tops are kept
  by row key (`PaycheckCell`), so a cell that does not move keeps a valid record across data changes.
- Targets: a row's cell top under the collapsed pills (a month = its first row). Home opens at the top of the list
  (whole header out) when it is in the first month, else under the pills. Header text (`monthKey`) is React state in
  the header only; a tap sets it at once and the months a glide passes are ignored (`glideMonth`).

## Behaviour change to know
- A tapped month lands collapsed, so the hero shows only at the top of the list (John's pure-function design). With
  Pro and sources from earlier months, launch opens on the pills and the current month's hero is not shown at all.
  `paychecks.yaml` and `pro.yaml` steps that waited for "Go to this month" after a chart tap were changed to check
  the selected pill and the month's section title. Today has no flow coverage now (it needs earlier months).

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build on Metro)
- tsc, lint clean; `.maestro/qa/` smoke, paychecks, pro pass. `settings` fails at its Language row tap (lands
  under the sheet header), an unchanged Settings step; its edited first wait passes.
- `simctl io recordVideo` per frame: slow drags Dec→Jan→Feb→Mar and back (Pro), pill slides frame by frame as the
  next title passes; taps on May (from the top, across the large title) and Today (Sep→Dec, earlier-month data
  made by a scratch `demoData` change, reverted): one 0.4-0.6 s scroll, header and title collapse together, no
  blank frame. Reduce Motion: lands in one frame. Cold launch: first frame already in place.
- Screenshots: Dark and Light, free and Pro mock, Arabic (pill on Dec, chart mirrored), tab return, Erase all data
  → Welcome at the top, then sample data at the top.

## Pitfalls
- No React Compiler here: worklets defined in a hook body are new each render, so the ones the JS side calls are
  made once in a `useMemo` and read React values through derived shared values (`pin`, `firstRow`).
- A helper called from a worklet needs its own `"worklet"` (`pillStart`), or the UI runtime throws.
- Reveal and hide in the same UI tick: a `useAnimatedReaction` on `hidden` never sees the change; reveal directly.
- The React Compiler lint treats a property named `*Ref` on a hook's return as a ref: the list ref is `list`.

## Not verified / follow-ups
- Android and iPhone Duo not run (no large title, `pinTop` 0; same formulas). A drag during a tapped scroll is
  cancelled in `onBeginDrag`, but Maestro's swipe always started after the scroll ended, so it is not recorded. A vertical drag that starts on the chart or
  pills scrolls the chart, not the list (they are not in the list any more).
- On a day when all of this month's paychecks are past, free also opens on the pills (home is next month), and the
  flows' first `".* · left over"` wait would fail; not seen today (2026-12-01).
