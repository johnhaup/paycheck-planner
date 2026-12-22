# Android questions · #432

Release 8b9073b on runner API 35 with App Kit 0.6.0. QA only.
Both themes showed outlined Sort choices above the tabs, red Delete and quiet Cancel
over Settings, and only OK when Gmail was disabled. Outside and Back kept Grouped
and stayed on Expenses, canceled Erase in Settings and left the error until OK.
TalkBack focused the Erase title and body, then Delete, Cancel and back to the title.
Use hardware gestures on the AVD. Android shell input taps bypass touch exploration.
At 2.0 all Sort choices fit. A shorter viewport forced scrolling to Cancel in Arabic RTL.
Drive was signed out with zero device accounts. Signed-in check filed as #457.

![Dark and light Sort, Erase and link error](432/asks.jpg)
![TalkBack focus loop](432/focus.jpg)
![Large English and Arabic plus Arabic scroll endpoints](432/scaling.jpg)

Settings passed. Expenses passed on rerun with Gboard handwriting disabled after its tutorial covered validation. Typecheck, lint and 204 tests passed.

Resumed on the same app code after the runner timeout. A fresh API 35 install
confirmed Back canceled Erase in place and only OK dismissed the no-mail error.
[Reviewed screenshots on the issue](https://github.com/johnhaup/paycheck-planner/issues/432#issuecomment-7949325508).
