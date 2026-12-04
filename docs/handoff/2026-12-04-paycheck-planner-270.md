# paycheck-planner-270: a vertical drag on the chart or pills scrolls the list (2026-12-04)

## What changed and why
- Since #257 the header is an absolute sibling over the list, so a drag that starts on its controls (chart's
  horizontal `ScrollView`, bars, pills) never reached the list. The hero was fine (`pointerEvents="none"`).
- `usePaycheckScroll` now returns `headerPan` (RNGH 3 `usePanGesture`: `activeOffsetY ±8`, `failOffsetX ±8`,
  one finger). `PaychecksHeader` wraps its inner view in a `GestureDetector`. The pan drives the list through
  the existing `glideY`/`gliding` path (`scrollTo` every frame): offset follows the finger, a release over
  50 pt/s coasts with `withDecay` (UIScrollView deceleration), then `settle()` as after a native drag.
  A touch on the header stops a running glide or coast, as a touch on the list does.
- Clamped between the list's top (`topY`) and `contentHeight - listHeight + insets.bottom`: no rubber band.
  `contentHeight` comes from the FlatList's `onContentSizeChange`; `bottomInset` is a new option.
- `.maestro/qa/paychecks.yaml` (iOS block): a swipe from 45% (the chart) collapses the title, two swipes
  from 17% (the pills) bring the hero back.
- `.maestro/catalog-seed.yaml`: after Back from the Mesa Health paycheck it waits for that row, not the hero
  (the list is still scrolled and collapsed since #257).

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build on Metro, sample data, Pro mock, Dark)
- tsc, lint clean.
- Scratch flows with screenshots: at the top, chart swipe 45%→15% collapses into pills with the
  title in the bar. Collapsed, pill swipes 17%→80% bring back the hero and chart. Horizontal swipe on the
  bars scrolls the months (May–Nov), list unmoved. Tap on August scrolls to August 2027. Horizontal swipe on
  the pills scrolls them back to Dec with the list still on August. Fast flicks on the pills coast to Oct.
- `catalog.sh --seed` (CATALOG_SIMULATOR="Runner 1") gets past the Mesa Health `scrollUntilVisible`.
- `.maestro/qa/` on Runner 1 (dev build): 6/6 flows passed, including the new paychecks steps.

## Follow-ups / pitfalls
- The seed then fails at the Brightline step: `tapOn ... Brightline index: 0` matches the Dec 4 row that
  is under the pinned header (still in the accessibility tree) and taps a pill, so the list goes to March.
  Filed as paycheck-planner-274.
- `insets.bottom` leaves out the tab bar, so a header drag can stop up to a tab bar's height before the true
  end of the list (never past it). A drag on the list reaches the end as before.
- Not run: Android, iPhone Duo, Light mode (the change is gesture-only; it does not change any colours).
