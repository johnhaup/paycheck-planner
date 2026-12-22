# Paychecks shortfall line · #459

ShortfallLine reacts to visibility on the UI thread. Only the reaction body reads
collapse, so scrolling cannot restart an exit. The expanded header springs and fades.
The collapsed header closes after the fade completes. Reduce Motion skips both.
React retains the exiting label until completion.

Typecheck, lint and all 206 tests passed, including two for transition selection.
Runner 1, iOS 27, Metro, Maestro, sample data and mock Pro. Tap the upcoming
Brightline amount, save $3, then tap it again and choose Use usual amount.
The card groups its accessibility label. Tap the amount near the right edge
and account for the extra line when tapping again.

Dark recording at 640 px height showed the chart bottom moving 295 → 298 → 303 →
308 → 314 → 317 and back through intermediate positions while the warning faded.
After relaunch with Reduce Motion, Light jumped 295 → 317 and back in one frame
each with the warning. The first Welcome shot caught launch, so use the video frame.
Android verification is tracked in #463.

![Welcome, then the $1,094 shortfall and restored amount in Dark and Light](459/shortfall.jpg)
