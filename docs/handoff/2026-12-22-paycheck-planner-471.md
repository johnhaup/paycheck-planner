# Spotlight motion and dismissal

Pinned App Kit v0.6.6 (a20cd19) for UI-thread transitions and guarded completion.
Runner API 35 Release. Typecheck, lint, 214 app tests and 4 App Kit
useTourMotion tests passed, including the single callback during a fade.

- Try with sample data → Next. The outline and card moved together.
  Cold launch with all three Android animation scales at zero used fades only.
- Settings → Next. Moving rows stayed dim until Appearance settled.
  Forced rotation mid-step in this portrait app letterboxed Settings. The
  outline clipped the Sync label in that short window (app-kit#46).
  Rotating back during Next aligned the Data group correctly.
- Three rapid Back presses on Settings and three rapid Skip taps on Paychecks
  in separate launches each recorded one true update to the respective tour
  flag (temporary SQLite audit trigger on disposable emulator). Close and
  Income both worked afterward. No crash log.

![Glide, covered scroll, reduced motion](471/motion.jpg)
![Forced landscape Sync clipping](471/landscape.jpg)
![Back, Close, portrait Data, Skip and Income](471/screens.jpg)
