# #240 Android gate: settings flow could not find "Language, .*"

## Cause: stale flow, not an app regression
- After the Sync checks, `settings.yaml` scrolled UP only until "Currency, .*" was visible. On the
  Android emulator that scroll stops with Currency directly under the header and Language, the row
  above it, off screen. A few steps later `tapOn: "Language, .*"` fails. Settings itself is unchanged:
  the Language row is there, just above (screenshot of the failing step: Currency is the top row).
- It started at 740d54c because #233 added the Feedback section at the end of Settings, which changes
  where the up-scroll lands. #236's launch screen has nothing to do with it (the flow reached Settings fine).

## Change
- `.maestro/qa/settings.yaml`: both scroll-ups (the iOS iCloud block and the Android Drive block)
  now go to "Language, .*", the top row of the region section, so Language and Currency both show.
  No app code changed.

## Verified (Linux, AVD `runner`, Release APK of 740d54c from `_build-android`)
- Before: `settings` failed at `tapOn: "Language, .*"` exactly as in the gate.
- After: `settings` passes; the whole `.maestro/qa/` with `--exclude-tags ios` passes 5/5, exit 0.
- Screenshot after the new scroll-up: Pro row, Appearance, Language and Currency all on screen.
- `bunx tsc --noEmit`, `bun run lint` clean.

## Not verified
- iOS run of the changed iOS block (Linux machine). Scrolling up to the row above Currency cannot
  hide Currency on a screen that tall, so the risk is low; the iOS gate runs it.

## Lesson
- `scrollUntilVisible` stops as soon as its target shows. Scroll to the top-most row a later step
  taps, not to one below it.
