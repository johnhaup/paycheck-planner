# paycheck-planner-250: reminder time sheet fits its wheel

`app/date-picker.tsx`: in time mode the native spinner is wrapped in a 170 pt clipped `View`. The
iOS spinner reports 216 pt but draws about 170, so the sheet (`fitToContents`) kept ~46 pt of blank
rows under the wheel. Setting `height` on `DateTimePicker` itself does nothing: the native wheel
ignores it, only a clipping wrapper changes the measured size. Date mode (inline calendar) is unchanged.

## Verified
Runner 1 (iPhone 17 Pro, iOS 27.0), dark, Debug on Metro: `./scripts/catalog.sh 46-reminder-time` before
and after (the sheet is shorter; band under the wheel went from ~65 pt to ~44 pt, which is the home-indicator
inset plus the container's bottom padding). Scrolled the wheel an hour and tapped Done: the At row went
6:00 PM to 7:00 PM. `bunx tsc --noEmit` and `bun run lint` clean.

## Not checked
Light mode, Android (uses the system dialog, not this screen), iPhone Duo, large text.
`catalog.sh --seed` failed on the "Mesa Health" step on this simulator; the shot ran without it.
