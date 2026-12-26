# Android: keyboard sheet under the status bar when a link started the app · #525

## Cause
Not the keyboard lift. With no anchor, a link that started the app made its screen the root stack's
only screen: no `(tabs)` under it. Android cannot present a form sheet with nothing under it, so
react-native-screens drew it as an ordinary page from y 0 (`dumpsys activity top`: the Screen was
0,0-1080,2400 with 1389 px of content at its top, and Paychecks was not in the hierarchy). That is
the title under the status bar and the empty band above the keyboard; it only looked like a lift
191 px too high. Back then left the app, and every later link reused that broken root.

## What changed
- `app/_layout.tsx`: `export const unstable_settings = { anchor: "(tabs)" }`, so a link-started
  screen opens over the tabs (all platforms; also true for Settings, paywall, the forms).
- `src/components/InvalidLink.tsx`: only `router.back()`. The `router.replace("/")` branch of #523
  was for "nothing under the sheet", which can no longer happen.
- No change to the react-native-screens patch or `useKeyboardSheetStyle`.

## Verified (Release APK, font scale 2.0)
- `runner` AVD, Request a feature, Send bottom / keyboard top: before 1284 / 1517 after a link start;
  after 1475 / 1517 for a cold link start, a second open in that activity, Back out of Paychecks
  (activity finished, same pid) then a link, and launcher then link. Sheet top 191, status bar 128.
- `fold` AVD unfolded, bill amount sheet by link after force-stop: Electric title at 397 (578
  without a custom amount), Use default amount ends 1440, number pad from 1479. Same numbers for
  launcher then link.
- Cold start by an invalid amount link: lands on Paychecks, app alive.
- typecheck, lint, 260 tests.

## Not verified
- iOS (this is the Linux machine). The anchor changes cold link starts there too: the linked sheet
  now has Paychecks under it instead of being the root. Folding and unfolding with the sheet open
  was not repeated: nothing native changed and a launcher start builds the same stack as before.

## Pitfalls
- A sheet that looks mis-lifted: check `adb shell dumpsys activity top` first. A form sheet whose
  Screen is the full window with nothing under it is a navigation state problem, not an inset one.
- The fold has two displays: `adb exec-out screencap -d <id> -p` (ids from
  `dumpsys SurfaceFlinger --display-id`), otherwise the PNG starts with a warning line.
- `paycheck-planner://demo` does nothing in a Release build; tap Try with sample data.
