# paycheck-planner-428: app-kit v0.4.9, tour scrollbar check

## What changed
- `@johnhaup/app-kit` `#v0.4.5` → `#v0.4.9` (package.json; bun.lock resolves 4ddb8f4). That brings in 0.4.6–0.4.9: More apps
  `pro` flag, cross-fade while a step scrolls to its target, optional `cardLine`/`cardMaxWidth` theme fields (unused here),
  and the scrollbar change: `persistentScrollbar={isTextClipped(textHeight, viewportHeight)}`. No app code changed.

## Verified (runner AVD, Pixel 6, API 35, Release APK via `runner devapp`, font scale 2.0)
- typecheck, lint, test (147) pass.
- Settings step 2: no scrollbar track. Steps 1–4 all advance.
- Settings step 1: **track still shown** (solid grey, thumb fills it), though the whole text is visible.
- A temporarily lengthened step 1 text (14x, reverted) clipped at text 1121 / viewport 716 dp: **no track**, not even
  after dragging the text.
- Cause (values logged from a throwaway patch of the dev build's app-kit): the text viewport lags one render. Step 1
  goes viewport 66.7 (still in the 160 placeholder) → 105.14 = text, so the prop goes true then false. On Android, RN maps
  the prop to `setScrollbarFadingEnabled`, and flipping it on a mounted ScrollView does not redraw the bar reliably: a
  true→false flip leaves the track drawn, a false→true flip draws none.
- Candidate fix, tried in the same throwaway build: clipped = `cardHeight > placement.maxHeight + 1` (same render) and key
  the ScrollView on it. Steps 1 and 2 had no track; the clipped card had a persistent track. Filed as app-kit-16, with
  paycheck-planner-429 to pin the tag that fixes it.

## Pitfalls
- bun's cached app-kit clone (`~/.bun/install/cache/<hash>.git`) needs `git fetch --tags origin` before a new tag resolves.
- `runner devapp` leaves `createBundleReleaseJsAndAssets` UP-TO-DATE when only node_modules (or sometimes only a .json)
  changed. Append a throwaway comment to a .tsx file to force a rebundle, and revert it after. Gradle does not see a patched
  node_modules file, so rebundle again once it is restored, or the next run ships your patch.
- `adb shell input swipe` flings past the tour's text ScrollView without scrolling it; a stepped
  `input motionevent DOWN/MOVE/UP` drag scrolls it.
- Leave the dev build's node_modules exactly as you found them (here: restored, then rebundled).
