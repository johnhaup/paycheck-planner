# paycheck-planner-235: Request a feature sheet on Android

## What changed and why
- Defect found and fixed: at font scale 2.0 the keyboard covered Send. `app/feature-request.tsx` capped the
  sheet at window − top inset on Android, assuming the sheet lifts by the whole keyboard. react-native-screens
  4.30 (`SheetAnimationCoordinator.calculateKeyboardShiftHidingBottomInset`) lifts it by keyboard − navigation
  bar and stops its top at status bar + navigation bar height (97dp on the `runner` AVD). With the keyboard up
  the sheet may therefore be at most window − keyboard − top inset tall; its bottom padding (nav bar + 16)
  slides behind the keyboard and Send ends 16dp above it. iOS and the keyboard-down case are unchanged.
  (`useKeyboardState` height on Android includes the navigation bar: 336dp here, window 914dp.)

## Verified (Linux, AVD `runner` API 35 read-only, Debug build on Metro, dark unless noted)
- Settings → Request a feature: sheet opens, Send disabled, Send above the keyboard; back hides the keyboard,
  a second back closes the sheet. `.maestro/qa/settings.yaml` passes on Android (Request a feature step and
  everything after it; the launch needed dev-launcher taps, see pitfalls).
- `bunx wrangler dev` of johnhaup/app-requests, no GITHUB_TOKEN, app at 10.0.2.2:8787: 202 → "Thanks! Your
  request was sent." toast, sheet closed; link only → 400 "Describe the feature in a few words, not only a
  link."; 9 curl requests then the app → 429 "Too many requests. Try again later."; wrangler stopped →
  "Couldn't send. Check your connection and try again.". Each error inline, red field, text kept, sheet open.
- Font scale 2.0: before the fix Send was cut by the keyboard; after it the hint (title scrolled away by
  design), field and Send show above the keyboard; network error wraps to two lines; keyboard down shows all.
- Font scale 1.0 unchanged. Arabic: title, hint, field text and error right-aligned. Light mode looks right.
- `bunx tsc --noEmit`, `bun run lint`, `bun test` (60 pass).

## Follow-ups
- `src/components/AmountSheet.tsx` uses the same Android cap (window − top inset). Not checked here; at large
  font scales its Done button may sit under the keyboard the same way. Same one-line fix if so.

## Pitfalls
- `wrangler dev` here needs `--ip 127.0.0.1` (default localhost bind fails with os error 99).
- The Android dev launcher ignores Maestro's `--initialUrl`: tap the Metro server row, Continue, then close the
  dev menu (turn off "Tools button" or taps near the top can open it).
- In Debug the expo-iap "Error fetching products" LogBox toast swallows taps until dismissed (Release has none).
- Changing font scale recreates the activity: a dev build reloads JS and logs "Access to closed resource".
- Fast refresh does not re-measure an open formSheet; close and reopen it after changing its size logic.
