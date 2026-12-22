# Paychecks Welcome overlay · #449

Memoized the overlay style with gutters, measured top and animated opacity style.
Only a null top hides the overlay. Zero remains a valid position. Fade timing is unchanged.

Typecheck, lint, targeted ESLint check for inline style arrays and objects, and 202 tests passed.
Runner 1, iOS 27, Metro and Maestro with tips skipped. Paychecks → Add income source →
QA Payroll, $1,500 weekly → Add income source. Frame review in Light and Dark showed
Welcome dimming, then overlapping the chart and cards with no cut or flash during the swap.
The expanded title stayed put. A blue dev banner appeared after the list settled.
An initial scratch run missed the empty amount validation. Both direct-entry saves passed.
Android was not run. The existing effect that starts the fade is tracked in #448.

![Light and Dark, each showing Welcome then the first two paychecks](449/welcome.jpg)
