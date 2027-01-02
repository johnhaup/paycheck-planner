# #573 iOS regression triage

Reviewed both private mbp-512 failure screenshots at 8c5f3c1. Expenses showed
Internet's focused due day with 18 typed. Pro showed the original pay amount
selected. Neither had a software number pad. Both stopped waiting for Delete.

The two flows were unchanged between 8c5f3c1 and 694437e. #570 adjusted other
flows' month summary assertions. #564 added Pro set-aside coverage downstream
of the interrupted step. Open #4 describes keyboard overlap, a different
symptom. The screenshots match the minimized-keyboard failure in brain QA.

Runner 1 on mbp-1tb had AutomaticMinimizationEnabled set to 1. Set it and
HardwareKeyboardLastSeen to NO before launches. Expenses passed end to end.
Pro entered and saved $2,100, then its Back tap left Pay date open. The flow
now waits for dismissal to settle and retries the tap if the UI stays put.

Runner #234 tracks initializing the software keyboard for iOS regression.

Reviewing the first Pro rerun exposed a false pass: the cushion row read $0
while the header showed a $900 shortfall. Scoped currency reads to the
balance header and verified the computed input before saving.

Runner 1 Debug/Metro: Expenses and final Pro both passed. Captures showed
Internet due on the 18th, the $2,100 override, $100 of $500 set aside with
$0 left over, and Buy/Restore after mock revocation at XXXL. One intermediate
Pro run was interrupted by CoreSimulator shutting down after the set-aside
capture. Reacquiring the simulator and rerunning completed all checks.
Typecheck, lint, and 314 unit tests passed.
