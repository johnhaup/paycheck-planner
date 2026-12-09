# paycheck-planner-369: iOS run of the paychecks and settings flows after #368

**Result:** #368's new steps pass on iOS and are near no-ops at the default text size (the label is
already on screen): Available 0.3 s, pay-amount control 1.6 s (scroll UP), Hide cents 0.3 s, Pro row
0.3 s, Ocultar decimales and Cent ausblenden about 4 s each (the sheet opening). No #368 step changed.

**One step changed** (`settings.yaml`, iOS-only XXXL block, not from #368): `scrollUntilVisible: Light`
with `centerElement: true` failed every run. At XXXL each Maestro swipe takes about 4 s on this Mac
(large hierarchy), so Light was found on the 4th swipe at ~17 s, then the centring swipe pushed it
past centre and the 20 s default ran out. Now: scroll DOWN to "System" (the last stacked segment), no
centring, `timeout: 60000`. Light and Dark are then on screen above it, and the below/rightOf asserts
are unchanged. That scroll took 22.1 s in the passing run. Android skips this block (`platform: iOS`).

**Verified** on `Runner 2` (iPhone 17 Pro, iOS 27.0, dev build on Metro 8083; the runner gives the
job this simulator, not `Paycheck Planner QA 27`, which does not exist on this Mac):
- paychecks: run 1 failed, runs 3 and 4 passed in a row, unchanged. Run 1 failed at `tapOn: Mark Internet
  unpaid` right after the rating sheet closed: the app's accessibility tree came back empty
  for that one snapshot (screenshot showed the row). This is a transient XCTest snapshot after the rating sheet, not a #368 step.
- settings: runs 1 and 3 failed at the XXXL Light step (above). Run 4 was spoiled by a second Maestro
  session I started by mistake. With the fix, runs 5 and 6 passed in a row (306 s, 281 s).
- `settings-xxxl` screenshot: Light, Dark (selected), System stacked full width, Hide cents below.
- `bunx tsc --noEmit`, `bun run lint`, `maestro check-syntax`: clean.

**Not verified:** a Release build or the gate simulator (agents may not build). Android needs no rerun:
the only changed step is inside `runFlow: when: platform: iOS`.

**Lessons**
- Optional asserts right after opening Settings at XXXL see only the header: the rows are below the
  fold until scrolled. A "not found" there is not a hierarchy bug.
- `~/.maestro/tests/` is shared by every job on this Mac; pass `--test-output-dir` to find your runs.
- Never start a second `maestro test` on the same simulator while one runs: both sessions fail.
