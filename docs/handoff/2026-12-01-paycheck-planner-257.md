# paycheck-planner-257: Paychecks header out of the scroll content, motion on the UI thread (2026-12-01)

## What changed and why
- Rewrite of the mechanism (design decided with John 2026-12-01, in the issue). Split: `app/(tabs)/(paychecks)/index.tsx`
  (data, opening, tab return), `src/hooks/usePaycheckScroll.ts` (scroll model), `src/components/paychecks/PaychecksHeader.tsx`,
  `PaychecksList.tsx`. Gone: `PinnedHeader.tsx`, `stickyHeaderIndices`, the jump fade, `attemptJump` and its retry timers,
  the `collapse` accumulator, `finishCollapse`, the reflow timer, the chart's `useEffect` scrolls.
- Header: absolute sibling over the list; the list starts with a spacer the header's height. `translateY = max(-y, pinTop -
  collapseDistance)`, collapse = `(y + pinTop) / distance`: pure functions of the offset. Non-interactive parts are
  `pointerEvents="none"`, so a drag on the hero scrolls the list; chart, Today and the short line take their taps.
- `monthProgress` (derived on the UI thread from row tops kept by row key in `PaycheckCell`): the month whose first row
  reached the header's bottom, plus the next month's title passing under the pills (last 48 pt). Pill x, bar colours,
  pill fills and the chart's horizontal `scrollTo` (selected month centred, clamped) all derive from it.
- App-run scrolls (month/pill tap, Today, short line, the #196 settle): one worklet `withTiming` on `glideY` applied with
  `scrollTo(ref, 0, y, false)`, 300-600 ms by distance, `ReduceMotion.System`. Chosen over UIKit `animated: true` so a drag
  cancels it in `onBeginDrag` and the header follows in the same frame.
- Opening (launch, new dataset, tab return): `open(key)` anchors at a row, re-applied on scroll and layout events until the
  first drag; the list shows once it is there. No timers. Header text (`monthKey`) is React state in the header only; a tap
  sets it at once and months a glide passes are ignored (`glideMonth`).

## Behaviour change
- A tapped month lands collapsed: the hero shows only at the top of the list. With Pro and sources from earlier months,
  launch opens on the pills. `paychecks.yaml`/`pro.yaml` now check the selected pill and section title instead of
  "Go to this month"; other flows wait for ".* paychecks". Today has no flow coverage (needs earlier months).

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build on Metro)
- tsc, lint clean; all six `.maestro/qa/` flows pass. `settings` failed at its Language tap (#240 flake: the UP scroll
  stopped with Language under the sheet header); its two UP `scrollUntilVisible` steps now use `centerElement`.
- Per-frame recordings: slow drags Dec→Mar and back (Pro), pill and chart move with the list; taps on May (across the large
  title) and Today (scratch earlier-month data, reverted): one 0.4-0.6 s scroll, header and title together, no blank frame.
  Reduce Motion lands in one frame. Cold launch: first frame in place.
- Screenshots: Dark/Light, free and Pro mock, Arabic (mirrored chart), tab return, Erase all data → Welcome at the top.

## Pitfalls
- No React Compiler: worklets the JS side calls are made once in a `useMemo` and read React values via shared values.
- A helper called from a worklet needs its own `"worklet"` (`pillStart`).
- Reveal and hide in the same UI tick: a `useAnimatedReaction` never sees it; reveal directly.
- The React Compiler lint treats a `*Ref` property on a hook's return as a ref: the list ref is `list`.

## Not verified / follow-ups
- Android and iPhone Duo not run (no large title, `pinTop` 0, same formulas). A drag during a tapped scroll is cancelled
  in `onBeginDrag` but not recorded. A vertical drag starting on the chart or pills does not scroll the list.
- When all of this month's paychecks are past, free opens on the pills (home is next month): income/expenses/smoke/
  settings wait for ".* paychecks" now, but `paychecks.yaml` and `pro.yaml` still read the hero first; not seen 2026-12-01.
