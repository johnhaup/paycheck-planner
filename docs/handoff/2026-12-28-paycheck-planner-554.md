# Animate the one-time expense close (#554)

A persistent Reanimated layout boundary transitions the form cell to the
button's height while the outgoing form fades. Close dismisses the keyboard
explicitly so the keyboard-aware scroll view and the layout transition can
run together. The same close path handles Add and Cancel.

Typecheck, lint and all 288 unit tests passed. Runner 1, iOS 27.0, Debug on
Metro, December 15 Mesa Health, sample data.

- [Empty Paychecks](554/empty.png) shows the sample-data entry point.
- [Dark open](554/dark-open.png) shows Haircut and 30 above the number pad.
- [Dark closed](554/dark-closed.png) shows the button below the Available rows.
- [Dark reopened](554/dark-reopened.png) shows blank fields and focus on Payee.
- [Dark assigned](554/dark-assigned.png) shows one $30 Haircut under This paycheck.
- A second dark submission captured the [transition frames](554/motion.png).
  The form moves during dismissal and fades out, the Available rows move
  through intermediate positions, and the button and list settle above the tab bar.
- [Light open](554/light-open.png) shows the focused form above the keyboard.
  [Light closed](554/light-closed.png) shows the Available rows and button after Cancel.

The Maestro driver disconnected after the dark submit and reopen. AXe 2.0.4
worked for the recording, hierarchy and Light checks. No Android device check.
Existing inline props are tracked separately in #555.
