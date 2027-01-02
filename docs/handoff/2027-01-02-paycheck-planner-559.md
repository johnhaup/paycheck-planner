# Paycheck Planner #559

- App Kit v0.12.8 serves both amount editors, the existing AskProvider, and the first-card layout fix for #568. Shared implementation is commit 679af2d.
- The amount routes are transparent with no route animation. Save, Reset, and Cancel call the sheet ref, and only onClosed pops a valid amount route. Existing writes run after close. The sheet uses the modal palette, handle, scrollable body, and fixed app-button footer.
- Feature request and Move bill still use the native form-sheet helpers, so their helpers and tests remain.
- Typecheck, lint, and all 314 unit tests passed.
- iOS 27.0: recording shows the amount editor slide up and slide down on scrim and Save. Maestro also checked Cancel, a short pull retaining the sheet, and full pull dismissing it. With Reduce Motion on, it opened in place. Settings Erase all data confirmation opened and Cancel returned to Settings.
- Read screenshots of the empty Paychecks screen, the final Settings spotlight card, the focused dark pay editor, and the light bill editor at XXXL. iPhone Duo iOS 27.1 screenshots showed the 520-point cap when unfolded and keyboard clearance upright, sideways, and after folding.
- VoiceOver focus and return still need verification. Android hardware Back, TalkBack, motion, keyboard, and fold checks are in the grouped runner record. The capture commits preserve earlier evidence in branch history.
