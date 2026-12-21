# Paychecks Android gate · paycheck-planner-441

- Stale Maestro assumption introduced in 86f50ea, targeting Car Registration since bf77612.
  Both Android runs at 943eaaa failed at Recent. Step 106 shows Haircut and Car Registration
  immediately below the Pay date toolbar, with the heading scrolled off the top.
  The expense saved, no sheet blocked it and logcat showed no app crash.
- 43f172d added no footer to Pay date, 8a5d9ee changed no save prompt here and 943eaaa
  changed lint only. The detail screen didn't change since ddfe2e5.
- After locating Add Car Registration, scroll back up to Recent before the screenshot and tap.
  Keep the shared APP_ID with the common package as default for runs without an environment flag.
- Android Release on a fresh runner AVD, font 1.0, software keyboard enabled, animations off.
  Both clear-state runs showed Recent, Haircut and Car Registration together. Tapping the latter
  moved it under This paycheck. Typecheck, lint and 149 tests passed.
- Linux cannot run the iOS simulator. Follow-up #445 covers the shared flow there.
