# #550 Month-end smoke sample budget

The smoke flow matches a dated Brightline Co. or Mesa Health card before the
tours and again after relaunch. Brightline's first Friday can fall next month.

- Runner 1, iOS 27.0, Debug on Metro. Full smoke passed with the December 27
  seed in Dark (two December Mesa Health cards, dated 15 and 30) and with a
  temporary December 11 seed in Light (December 11 Brightline card, four
  December paychecks). Both runs passed both tours and the relaunch checks.
- Inspected the seeded chart and relaunch captures. Separate settled captures
  showed Paychecks Welcome, No income yet and No expenses yet in both themes.
  The built-in Welcome captures caught the launch splash.
- Removed both temporary overrides and released the simulator. Maestro syntax,
  typecheck, lint and all 288 unit tests passed. The full suite and Release
  smoke remain for their normal gates.
