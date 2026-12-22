# Android floating controls · #436

Release 7278c46, Android font scale 2.0. Try with sample data, then open Pro,
Electric on Mesa Dec 30, Brightline Dec 25, Move a bill and Settings → Request a feature.
Used routes with those sample IDs for repeatability. No purchase or request sent.

## Phone
Rows are Light gestures, Light three buttons, Dark gestures, Dark three buttons.
Columns show Pro during loading and at the end with the store unavailable,
bill, pay, Move before and after scrolling, and Request. CSV and the final
paycheck clear the fade. The short forms fit without scrolling with the IME closed.
Move ends at y=2295 or 2232, 42 px (16 dp) above navigation at 2337 or 2274.
The solid background continues to the bottom.
![Phone](436/phone.jpg)

## Phone keyboards
Same rows. Electric Save and reset, Brightline Save and enabled Send clear
the IME. Let the IME finish closing before measuring the navigation inset.
![Keyboard](436/keyboard.jpg)

## Fold
Unfolding with the keyboard open could clip the bottom of Send. Both amount
routes and Request now share one height cap and let Android measure the lift
against the full window. Wide Android sheets reserve the bottom inset and
16 dp with the keyboard open. Phone and iOS height formulas stay the same.
Light then dark, two rows each. Pro ends with CSV, controls on the right.
Move before/after, bill and pay stay left. Request before and after unfolding
keeps the text and clears the keyboard (dark Send bottom 1333, IME top 1372).
![Fold](436/fold.jpg)
![Unfolded number pads](436/numbers.jpg)

## TalkBack on runner
Tab with TalkBack active reached the last paycheck, Move, Retry, Restore,
both Saves, reset, request field and Send. Touch exploration reached CSV
and the disabled purchase button. Swiping left focused both amount hints.
TalkBack focus verified visually. Speech and live purchases unverified. No Maestro run.
![Focus](436/focus.jpg)
![TalkBack exploration](436/explore.jpg)
Typecheck, lint and 211 tests passed, including keyboard gap coverage.
