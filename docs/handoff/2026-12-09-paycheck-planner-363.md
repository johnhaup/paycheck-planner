# paycheck-planner-363: launch and sample-data fades wait for the list

## What changed and why
- The Paychecks list mounts its rows in batches of ten (`windowSize` keeps every row), and each batch
  stalls the UI thread: 230-330 ms in Debug, then another 100-150 ms just after the batch reports its
  layouts. Pro's year is 50 rows, about 4 s of batches in Debug. Any fade running then was cut to 1-2 frames.
- `usePaycheckScroll`: `allRows` (the last row is measured) and a reaction that calls
  `markFirstScreenDrawn` (`src/stores/launchStore.ts`) once the list is shown with every row in it
  (Welcome has none, so it is drawn at once). `holdAnchor` reveals a sample-data swap only when every
  row is in; the swap's fade-in then waits `SWAP_SETTLE_MS` (300) for the trailing stall, restarted by
  any layout during the wait, never restarted once the fade runs. Launch and tab returns reveal as before.
- `LaunchAnimation`: the hold and fade start from the later of "stub played" and `firstScreenDrawn`;
  `HOLD_MS` and `FADE_MS` unchanged. If the list never reports, the cover fades 5 s after the stub.
- `index.tsx`: "Try with sample data" measures Welcome and lays a copy over the list at that spot
  (no touches, hidden from accessibility). Welcome dims to 0.4 in 90 ms and stays until the paychecks
  cross-fade in; the copy goes when `swapFade` is back at 1.
- `PaycheckCell` deletes its row from `rowLayouts` on unmount, so Erase all data then the sample again
  cannot find the old rows measured.
## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, Debug on Metro, `simctl io recordVideo --codec hevc`, `simctl launch`, no Maestro running)
- Cold launch, sample year + Pro (mock store). Before: Light 39.8 -> 222.5 in 1-2 frames, Dark 36.6 -> 59.4
  in one. After: Light 17/17/17 fade frames, Dark 16/15/16 (patch brightness steps, 60 fps).
- Fresh install launch (Welcome): 19 fade frames, starting 0.3 s after the stub ends, as before.
- Sample swap, fresh install, distinct frames by hash (brightness cancels in a cross-fade): Welcome dims in 4-5 frames and stays put (no jump, no empty
  frame), then the cross-fade is 10-15 frames (Dark/Light x free/Pro). Dimmed wait: ~1.5 s free, ~5.3 s Pro.
- Reduce Motion launch: 14 fade frames. `.maestro/qa/` 6/6 pass (settings: Erase all data, sample again).
- Release: NOT a Release build. The only simulator Release app (DerivedData, 2026-12-04) lacks
  expo-application/-clipboard/-store-review, which today's bundle requires at load, and agents may not
  build. Instead production JS (`expo start --no-dev --minify`, second Metro) in the Debug client, Light,
  Pro year. Launch before 12-13 frames, first ~100 ms lost; after 15-17, none lost, stub-to-fade
  0.35-0.55 s (designed 0.3). Swap before: 330 ms empty, 4-frame pop; after: dimmed Welcome ~2.1 s,
  then a ~12-frame cross-fade.
## Follow-ups
- Check launch and swap on the next TestFlight/Release build. If the Pro swap's dimmed wait (~2 s in
  production JS) feels long, fewer, larger batches (`maxToRenderPerBatch`) may shorten it; watch the stub.

## Pitfalls
- A `useAnimatedReaction` runs again only for shared values read in its own prepare function, not
  inside a worklet it calls: the first version read the rows through `allRows()` and never fired.
- `useDerivedValue` from a React value (`lastRow`) reaches the UI thread after the new rows' layouts can,
  so the swap also requires a known last row.
