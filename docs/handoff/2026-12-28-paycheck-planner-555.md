# Pay date detail inline props (#555)

The one-time form uses stable focus, blur, submit and layout callbacks. The
summary now receives a memoized embedded Mark all paid element.

Typecheck, lint and all 288 unit tests passed. Verified on the runner's iPhone
and unfolded iPhone Duo using the branch's Metro bundle.

- [Empty Paychecks](555/phone.png) showed the sample-data entry point.
- [Payee](555/payee.png) opened focused. Software keyboard Next moved focus
  to [Amount](555/amount.png) and opened the number pad.
- [Cancel](555/closed.png) closed the form and keyboard. Reopening gave blank
  fields. Entering [Q and 42](555/filled.png) and tapping Add placed
  [Q $42.00 under This paycheck](555/assigned.png).
- [Light mode](555/light-check.png) showed the open form above the keyboard.
  [Blank submission](555/light-validation.png) showed the required-payee error.
- On the Duo, the [embedded action](555/embedded-before.png) marked both bills
  paid and showed [Undo](555/embedded-after.png). The action disappeared.

The empty Paychecks entry point was checked. A paycheck with zero assigned
bills was not separately exercised. No follow-up device pass is needed for
this shared memoization cleanup.
