# Captures for #564 (deleted before the PR)

Device: `Runner 1` (`065280BA-DAB6-4461-B21D-5DE57CAA891B`), the runner's dev build on Metro 8082
(`runner sim acquire`, then `runner devapp`). Run from this folder:

1. `./setup.sh`: `00-pro.yaml` erases the app, loads sample data and buys Pro on the mock store;
   then the app is stopped and `seed.sql` replaces the budget in its SQLite file with the ticket's
   example: Job pays 2000 every 2 weeks (Dec 18, Jan 1, ...), Rent 1100 and Power 400 on every
   paycheck, set-aside Savings planned at 500 ("Shrinks if short", goal 3000): exactly budgeted.
2. `m <flow>` (see `setup.sh`) runs one flow; each flow relaunches with `-proStoreMock` (keeps Pro)
   and ends in `takeScreenshot`. Shots land here as PNG, named for what they show.
   - `10-*.yaml` shrink: Power +30 on Jan 1 (470 "of $500.00"), then -20 (500, 20 left)
   - `20-*.yaml` absorb (edit Savings in Expenses), `30-*.yaml` takes what's left
   - `40-*.yaml` mark set aside, then change Power: amount stays, goal counts it
   - dark / XXXL: launch arguments in the flow (`-AppleInterfaceStyle Dark`, content size)
