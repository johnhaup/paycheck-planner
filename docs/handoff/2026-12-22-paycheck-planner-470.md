# Android tour accessibility

Pinned App Kit v0.6.5 for the stable screen wrapper. The combined Release
build used v0.6.6, which includes the fix. Typecheck, lint and 214 tests passed.

API 35 runner, clean launch → Try with sample data → Skip → Settings → Back.
TalkBack 15 swipes cycled through the Paychecks card only. Exploring the gear
or the highlighted reminder switch could not reach it until dismissal.
Skip restored gear focus. Hardware Back restored reminder focus in Settings.
Both seen flags persisted and the crash buffer stayed empty.
Use virtual touchscreen events for TalkBack gestures. adb input taps can
activate controls directly without touch exploration.

![Old and new card, TalkBack traversal, restored gear and Settings focus](470/focus.jpg)
