# Paychecks Recent flow on iPhone · paycheck-planner-445

Verification only: no app or flow change. #441 (4924d29) changed the shared
`.maestro/qa/paychecks.yaml` Recent steps for Android and Linux could not run them on iOS.

- Simulator: `Runner 1` (`065280BA-DAB6-4461-B21D-5DE57CAA891B`), iPhone 17 Pro, iOS 27.0,
  runner's Debug dev build on Metro (`-e METRO_URL=http://127.0.0.1:8082`), Dark.
- Commit tested: 1dc1b4d (`origin/main`, contains 4924d29).
- Result: `.maestro/qa/paychecks.yaml` passed end to end on the first run, every step
  COMPLETED, including the iOS-only Arabic and Japanese relaunches.
- `pay-date-recent` screenshot (Mesa Health Inc, Dec 15): the RECENT heading with Haircut
  $30.00 and Car Registration $168.00 are on screen together, below This paycheck
  (Phone, Streaming) and above Available.
- One tap on "Add Car Registration" under Recent: "Mark Car Registration paid" appeared and
  "Add Car Registration" was gone, so it moved under This paycheck.
- The scroll UP to "Recent" added for Android is a no-op-safe step on iOS: the heading was
  already on screen and the step completed without moving the row off screen.
- Typecheck, lint and 214 unit tests pass.

Not run: a Release build of the flow on iOS (agents may not build; the release gate does
that on every merge).
