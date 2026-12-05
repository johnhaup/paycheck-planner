# paycheck-planner-294: expenses flow text-size relaunch wait

- `.maestro/qa/expenses.yaml`, iOS XXXL block: after the relaunch it waited for ".* paychecks", which sits below the fold at AccessibilityXXXL (header, chart and Go Pro card fill the screen). It now waits for the "Expenses" tab, which is always on screen and is tapped next.
- No app code changed. The relaunch at default size (earlier in the flow) still waits for ".* paychecks"; it fits there.
- Verified: `maestro --udid <Runner 1> test -e METRO_URL=http://127.0.0.1:8082 .maestro/qa/expenses.yaml` passes end to end, XXXL block included.
- Pitfall: at accessibility sizes do not wait on text in the scrolling content; use the tab bar.
