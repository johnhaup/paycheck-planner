# paycheck-planner-245: screen catalog

A screenshot of every screen, taken by script, for looking at the design and for showing a treatment
before and after. Same setup as Sonic Casts and Plate Weight. No app code changed.

## What is there
- `.maestro/catalog-seed.yaml` wipes the app and fills it: the sample budget, Pro bought on the mock store,
  the payday reminder on, a Vacation set-aside (goal, icon) on Brightline, one Mesa Health bill paid, and a
  one-time $1,400 Car repair that leaves the next Brightline paycheck short. It takes the 8 shots that only
  exist on a fresh or free install (`00`, `02`, `06`, `20`, `30`, `40`, `50`, `51`).
- `.maestro/catalog/<nn>-<name>.yaml`, one flow per shot (35). Each starts with `steps/catalog-open.yaml`
  (relaunch with `-proStoreMock`, data kept), so any one runs alone. First digit = area: 0 Paychecks,
  1 Pay date, 2 Income, 3 Expenses, 4 Settings, 5 Pro. `49-settings-sync` launches itself with `-cloudSyncMock`.
- `scripts/catalog.sh` (`bun run catalog`) runs them on the `Paycheck Planner Dev` simulator against Metro and
  writes `catalog/` (ignored): `dark/*.png`, `shots.json`, `index.html` from `scripts/catalog.html`.
  The gallery is published by hand as an artifact; the link is on the issue.

## A treatment
In a worktree with Metro running: change the code, then
`METRO_URL=... ./scripts/catalog.sh --out catalog/<treatment> 31-expenses` and put that shot beside
`catalog/dark/31-expenses.png`. About 35 s a shot; `--seed` (about 3 minutes) once per simulator.

## Verified
2026-11-30 on mbp-1tb, iPhone 17 Pro simulator (iOS 27.0), a Debug build of `main` @ `6d8ccc6` against Metro:
`--seed` from a wiped app, then all 43 shots, each looked at. `bunx tsc --noEmit` and `bun run lint` clean.

## Not covered
- Light theme (a setting, not the simulator's appearance), large text, other languages, RTL, Android, the Duo.
- Toasts (Undo, "Sample data loaded"), validation errors in the forms, the share sheets (Back up, CSV) and the
  Files picker (Restore), the notification permission alert, sync's error, merge and delete-copy states,
  the paywall's store-unreachable state, a paid-up pay date, a set-aside with its goal reached.
- Amounts and dates follow the day the sample is loaded; shoot before and after in the same sitting.

## Pitfalls
- A switch row has no label on the switch, so the seed taps the Payday reminder switch by position. The
  permission alert can be gone before the tap on Allow lands, which then opens Language under it; the seed closes it.
- The one-time form's Add is tapped by position: with the keyboard up its accessibility frame stays under the
  tab bar and a tap by text opens the Expenses tab. Wait for the number pad before tapping.
- A swipe that ends on the floating tab bar switches tabs. Keep swipes above 85%.
- Search bills is hidden above the Expenses list until it is pulled down.
- The Debug build must be newer than the last native change (this run needed one after expo-cloud-sync v0.4.8).
