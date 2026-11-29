# paycheck-planner-219: Manrope everywhere (2026-11-28)

## What changed and why
- John picked Manrope (brain `principles.md`, Design taste, Fonts). `@expo-google-fonts/manrope` is installed and the
  `expo-font` config plugin in `app.json` embeds 400/600/700/800 only: on iOS as four files (one family, "Manrope"),
  on Android as one font resource family "Manrope" with each file at its weight, so `fontWeight` picks the real face.
  No `useFonts`: the font is in the build, so nothing renders in the system font first.
- `src/constants/font.ts` holds `FONT_FAMILY`. It is set in `AppText` (every variant, through the `start` style),
  `AppInput` (typed text and placeholder), the stack header title, large title and back title
  (`useStackScreenOptions`), the native tab labels (`app/(tabs)/_layout.tsx`, both platforms) and sonner's toast
  title, description and action button (`app/_layout.tsx`). Everything else already goes through `AppText`.
- `app/paywall.tsx`: the `LIST_MAX_SCALE` comment remeasured in Manrope (ru title word 153.4pt → 2.18x, ml row word
  133.5pt → 2.17x); 2 still holds.

## Verified (Runner 1, iOS 27, dev build on Metro)
- en Dark and Light: Paychecks (open and collapsed, pills), Expenses (and its native search field), income form,
  paywall, Pay date (back title, Mark all paid), toast. ru, el, de, fi: Cyrillic, Greek and Latin in Manrope; tab
  labels fit. ar, hi, ja: their scripts fall back to the system font per glyph, digits and Latin are Manrope.
- Tabular figures work: "$112.85" over "$1,650.00" line up (Manrope's tabular "1" is wide).
- XXXL (`UICTContentSizeCategoryXXXL`): Paychecks, Expenses, income form, paywall; nothing clips.
- tsc, lint, `.maestro/qa/` 6/6. Screenshots: branch `qa-screenshots`, folder `2026-11-28-219/`.

## Not changed / limits
- System UI stays in San Francisco: `Alert`, `ActionSheetIOS` (Expenses sort), the date picker, context menus.
- Header titles do not grow with Dynamic Type. They did not before either: `headerTintColor` already sent
  react-native-screens down its fixed-size font path.
- Greek's collapsed Go Pro pill shrinks its long text to fit (`adjustsFontSizeToFit`); readable, a little smaller.
- Android not run here: #221 (weights, tabular figures, toolbar and search field fonts, font scale 2.0).

## Pitfalls
- The Expenses search field came up in Manrope with no extra code. An `AppFont` module that set it through
  `UISearchTextField.appearance()` was tried and removed. Shapes are too close to tell by eye at 17pt: compare
  column ink profiles against CoreText renders of both fonts.
- `runner devapp` after adding a folder under `modules/` built without running `pod install`, so the module was
  not linked, and it cached that build under the new fingerprint. Run `pod install` in `ios/` and change the
  native source again to get a fresh build.
- Expo creates a module only when JS first asks for it, so `OnCreate` in a module JS never touches never runs.
