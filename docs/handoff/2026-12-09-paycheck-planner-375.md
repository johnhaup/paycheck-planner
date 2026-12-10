# #375 Paychecks: blurred band over the chart popping off when flicking back to the top

## What changed and why
- iOS 26+ gives every UIScrollView its own scroll-edge effects. The month chart is a horizontal
  `Animated.ScrollView` drawn over the list; collapsed, it sits under the navigation bar, so UIKit gave it a
  top edge blur of its own. After a quick flick back to the top that blur stayed over the bars for 300-500 ms
  and was dropped in one frame when the bar returned to its large-title state.
- New local Expo module `modules/scroll-edge-effects` (iOS only, autolinked like `layout-direction`):
  `NoScrollEdgeEffects` view hides top/bottom/left/right edge effects of the scroll view mounted inside it
  (`didAddSubview`), and restores them in `willRemoveSubview` because RN recycles scroll views.
- `src/components/NoScrollEdgeEffects.tsx` (plain `View` on Android) wraps the chart's ScrollView in
  `MonthBarChart.tsx`. The list keeps its own edge blur under the bar.
- Native change: needs `runner devapp` (dev client rebuild) on a fresh machine.

## Verified (Runner 1, iOS 27.0, Debug dev build, sample data, free)
- Recorded two 400 ms flicks down, three up (simctl recordVideo + Maestro), light and dark. At 60 fps the
  chart fades in sharp with the scroll position, no band over it while the hero is sharp; the large title
  returns after. Frame-to-frame mean difference over the chart region has no single-frame spike (light max
  ~10 while the whole list scrolls; the only spike in dark is the system large title appearing).
- Collapsed: pills pinned under the bar with the hairline, rows pass under them.
- `.maestro/qa/paychecks.yaml` passes; `tsc` and `expo lint` clean.

## Pitfalls
- Wrapping a scroll view in a native view: React Native mounts a ScrollView as a component view that holds
  the UIScrollView, so look one level down for it.
