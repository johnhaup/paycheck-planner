# paycheck-planner-225: Android fitted text draws at its measured size (2026-11-29)

## What changed and why
- React Native 0.88's `ReactTextView.onDraw` re-fits `adjustsFontSizeToFit` text with
  `TextLayoutManager.adjustSpannableFontToFit`, which scales the size spans by a ratio on each binary-search step,
  truncates to whole px each time, and does it in place on the spannable it keeps. Fitted text drew smaller than it
  measured (words in `AppWordWrapText` ~84 % at 2.0; card pay amount 22 px short of "left" at 1.3).
- RN is prebuilt, so no source patch. New config plugin `plugins/withFittedText.js` copies
  `plugins/fittedText/FittedTextView.java` + `FittedTextPackage.kt` into the app and puts
  `add(0, FittedTextPackage())` first in `MainApplication`'s package list. The new architecture asks packages for a
  view manager in order (`ReactInstance.BridgelessViewManagerResolver`), so this "RCTText" manager wins over
  `MainReactPackage`'s. Every `<Text>` is now a `FittedTextView` (a `ReactTextView` subclass).
- `FittedTextView` keeps RN's own fit flag false (so RN's onDraw never re-fits) except around `setFontSize` and
  `updateView`, which read it (paint size, ellipsis unchanged). Its own draw-time fit records the spans' original
  sizes and tries each candidate size from them: largest whole-px size whose layout fits the view's lines, width and
  height (1 px height slack for pixel-grid rounding). A text that fits draws at exactly its original size.
- Java for the view because `ReactAbsoluteSizeSpan` is Kotlin `internal` (public in bytecode, so Java can use it).
- iOS untouched (the plugin only has Android mods). `RefittedText` (fold remount, HAU-669) kept.

## Verified (dev build on Metro, `runner` AVD API 35, 1080x2400 @420dpi)
- 1.3: "$2,150.00" right edge 961 → 981 px, "$387.15 left" at 983. With a shrunk "-$11,958.52 left" both end at 820.
- 2.0: struck "Electric"/"Rent" fill their box; the line ends at the word's edge at Manrope's strike height;
  "$112.85" back to full size. A long word ("Telecommunications") fits, struck line matches it.
- 1.0: pixel diff vs #220's Release shot: identical except the hero's ".15" (nested smaller span, RN's drift had
  shrunk it a few px; now its real size) and 1 px on "$4.8k".
- 2.0 Paychecks, Income, Expenses: no clipping or ellipsis. `bunx tsc --noEmit`, `bun run lint`.
- Screenshots: branch `qa-screenshots`, folder `2026-11-29-225/`.

## Not verified / follow-ups
- Fold (`fold` AVD was busy): `RefittedText` still remounts on width change; the new view also re-fits from the
  original sizes on every size change, so `RefittedText` may now be removable. Check on the fold first.
- Release build / Android gate not run here; the plugin only runs at prebuild (CNG), so the gate's build picks it up.

## Pitfalls
- zsh: `$C:refs/...` in a push refspec is a history modifier (`:r`); write `${C}:refs/...`.
- `runner devapp` only works inside a runner job; outside one, `expo prebuild -p android` + `gradlew assembleDebug`.
