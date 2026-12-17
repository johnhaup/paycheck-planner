# 399: paychecks.yaml, one-time form taps landed on the keyboard or the tab bar

**Cause:** after Maestro's `inputText` the simulator's software keyboard is sometimes up and
sometimes hidden (typing goes in as a hardware keyboard). Maestro treats a control under either
one as visible:
- Keyboard up (the issue, #397 and #260 runs): `tapOn: "Haircut · .*"` hit the "e" key, Payee read "haie".
- Keyboard hidden (this run on `main`): the list never scrolled for a keyboard, the card stayed
  where it opened with Add under the floating tab bar, and the first `tapOn: "Add"` opened Expenses.
  The flow failed there, one step earlier than the issue's.

**Change (flow only, no app code):** `.maestro/steps/one-time-form-clear.yaml` taps the form's
title "One-time expense" (a plain label: the list's `keyboardShouldPersistTaps="handled"` closes
any keyboard, the number pad too), swipes up to the end of the list, where the whole card sits
above the tab bar, and waits for Add. `paychecks.yaml` runs it before each of its three taps in
the form: the first Add, the Haircut chip and the second Add. The `pay-date-suggestion`
screenshot is still taken before it, so it shows the form as it was filled in.

**Verified (Runner 1, iOS 27.0, dev build on Metro 8082):**
- `main` without the change: failed at "Mark Haircut paid" (screenshot: Expenses tab open).
- `paychecks.yaml` with the change: passed end to end. `pay-date-suggestion` shows Payee
  "Haircut", the "Haircut · $30.00" chip, Amount 35, Cancel and Add above the tab bar.
- Whole `.maestro/qa/` suite: smoke, paychecks, income and settings passed. pro and expenses failed
  waiting for the number pad's "Delete" key: the simulator showed no software keyboard (screenshot:
  pay amount sheet, no keys). Neither flow is touched here. The gate's Release simulator runs them.
- `bunx tsc --noEmit`, `bun run lint` clean.
- Not checked: the keyboard-up case. This simulator stayed in hardware-keyboard mode all session
  (tapping Payee brings up no keyboard), so the "haie" failure could not be reproduced. The fix
  relies on a label tap closing the keyboard, which is how the list works (`handled`).
- Not checked: Android (Mac). The step uses the same text and gestures there.

**Pitfall:** whether the software keyboard shows on a headless simulator changes from run to run.
A flow that taps near the bottom of a form has to work both with the keyboard up and with it
hidden. Close it with a tap on a plain label and scroll the target clear, rather than trusting
`assertVisible` or `scrollUntilVisible`, because neither one knows about the keyboard or the tab bar.
