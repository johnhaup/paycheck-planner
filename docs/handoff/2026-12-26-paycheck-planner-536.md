# #536 Settings Undo with month-end sample paychecks

The Settings Maestro flow now requires a dated paycheck card from Mesa Health or
Brightline Co. after Erase all data → Delete → Undo → Close. Brightline starts on
the first Friday on or after the sample seed date, which can fall in the next
month. The flow captures Paychecks immediately after the assertion.

- Typecheck, lint and all 278 unit tests passed.
- Full Settings flow passed on Runner 1, iOS 27, on December 26. The Light and
  Dark Paychecks captures showed Mesa Health on December 15 and 30. A targeted
  Dark run switched to January and showed Brightline on January 1.
- Full Settings flow also passed with a temporary December 15 sample seed. The
  device clock stayed on December 26. The restored December screenshot showed
  Brightline on December 18. The seed override was removed.
- Screenshots showed Settings in Light and Dark, Welcome after the final erase,
  the mock iCloud delete row after Cancel, and stacked appearance choices at XXXL.

The device was released. The rest of the Maestro suite and Android were outside
this targeted run.
