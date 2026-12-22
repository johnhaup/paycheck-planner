# Paychecks Welcome fade · #448

A Reanimated reaction measures Welcome when the first income arrives, then starts
the fade once the positioned copy has mounted. A missing measurement still lets
income through. Keep zero and negative positions. The row reveal and timing are unchanged.

Typecheck, lint and 204 tests passed, including two for transition steps.
Runner 1, iOS 27, dev build on Metro with tips skipped. Maestro checked both paths.
Frame review showed dimmed Welcome holding through the mount, then the chart and cards
overlapping it without a blank frame, cut or flash. The expanded title stayed put.
Dark used Try with sample data. Light used Add income source, missing name and amount
checks, then QA Payroll at $1,500 weekly. A dev banner appeared after the fade.
The first Dark screenshot caught launch, so the empty view below comes from video.
Use relative Maestro screenshot names. Android verification is tracked in #454.

![Welcome, overlap and settled Paychecks for Dark sample data and Light first income](448/welcome.jpg)
