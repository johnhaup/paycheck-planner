# Simulator capture plan

1. Run the static checks, then acquire the runner's assigned simulator and use its Metro URL.
2. Run `maestro --udid "$DEVICE_ID" test -e METRO_URL="$METRO_URL" .maestro/qa/paychecks.yaml` against the unmodified sample data.
3. Launch clean in English with tips skipped. Capture the empty Paychecks screen before loading synthetic data.
4. On the device's first day of the month, use the first visible paycheck and explicit bill dates of yesterday, today and tomorrow, plus one undated bill. On other days use an earlier paycheck in the current month when available.
5. Capture the paycheck card and Pay date detail in dark and light mode. Toggle the overdue bill paid in detail, check the card, toggle it unpaid, and confirm both screens restore the label. Compare the bill amounts and the left-over amount at each step.
6. Use `xcrun simctl io "$DEVICE_ID" screenshot <capture-path>` for each named state, inspect the image and commit it before taking the next one. Release the simulator before preparing the PR.

For the explicit-date fixture, run `python3 docs/handoff/paycheck-planner-572-captures/seed.py`
and `/Users/runner/bin/runner devapp`, then clear app state and tap Try with sample data.
The fixture creates one Brightline card with $11, $22, $33 and $44 bills and $1,870 left.
Restore the temporary edit to demoData.ts after the device check.
