# Spotlight theme changes

Pinned App Kit v0.6.7 (a1150db) for theme- and size-aware card styles.
Typecheck, lint, 214 app tests and App Kit's useTourCardStyles test passed.
Both app tours omit titles. The dependency test covers title color.

Android runner Release. Set Appearance to System before Try with sample data.
Wait for the toast to leave. Toggle with adb shell cmd uimode night yes / no.
Step 1 stayed visible. Fill, body, count and Skip matched each palette.
Only Dark showed a border and green outline. Next stayed green with white text.
Next moved the card and cutout together without a visible jump.
Forced rotation letterboxes this portrait app. In the short window the tour
skipped ahead to the tabs. Repeated rotation on the gear kept the same step,
aligned outline and fully visible card. iOS check filed as #474.

![Light, Dark, Light](472/themes.jpg)
![Next from balance to paycheck](472/motion.jpg)
![Gear in portrait, cropped letterbox and portrait again](472/rotation.jpg)
