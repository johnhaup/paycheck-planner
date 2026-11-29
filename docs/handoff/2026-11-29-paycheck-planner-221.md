# paycheck-planner-221: Android Manrope check (2026-11-29)

## What changed and why
- The Expenses search field (`headerSearchBarOptions`) typed and hinted in Roboto on Android. react-native-screens
  4.30 has no font option for it: `SearchViewFormatter` only sets text/hint/icon colours, tint and the placeholder;
  `titleFontFamily` exists for the toolbar title only.
- New config plugin `plugins/withAndroidThemeFont.js` (in `app.json` after `withOptionalPortrait`) puts
  `android:fontFamily` and `fontFamily` = `@font/xml_manrope` (the resource family the expo-font plugin writes) on
  `AppTheme`, so native views that take no font from JS draw in Manrope. RN text sets `fontFamily` itself and is
  unchanged. Side effect: native Android dialogs (`Alert`) also use Manrope now, matching "no system font".

## Verified (dev build on Metro, `runner` AVD API 35, 1080x2400 @420dpi)
- Before/after with the same JS: the search field's "Groceries" was Roboto without the theme item, Manrope with it.
- en, ru, el: Paychecks, Expenses, search field, Income, income form, paywall, Settings, toast, toolbar titles and
  Material tab labels all in Manrope (Cyrillic and Greek included; Manrope covers both).
- PRO badge (800): ink 480 px; Manrope files rendered at 26.25 px predict 800 → 506, 700 → 434, 400 → 285.
  600/700 measured in #220 (row title 243 vs 243.6 predicted; hero 7 bar 13 px vs Bold 12, Regular 7.5).
- Tabular figures: $112.85 over $1,650.00 (Paychecks), $220.00/$389.00/$250.00 (Expenses) line up.
- Font scale 2.0 (cold launch): Paychecks (open and scrolled), Expenses, search, Income, income form, paywall: no
  clipping. Toolbar titles stay fixed size (react-native-screens' fixed path, as on iOS since #219).
- `bunx tsc --noEmit`, `bun run lint`. Screenshots: branch `qa-screenshots`, folder `2026-11-29-221/`.

## Pitfalls
- Debug only: the dev client's floating Tools button sits over the Paychecks gear and catches taps near it; turn it
  off in the dev menu ("Tools button"). `cmd locale set-app-locales <pkg> --locales ru-RU` + force-stop switches the
  app language without the Settings UI.
- Changing font scale with the app open recreates the activity (`fontScale` is not in `configChanges`); in the dev
  build that logged "Access to closed resource" (uncaught promise). Cold launches are fine; not checked on Release.
- The emulator has no Play billing: the paywall shows its "Couldn't reach the store" state and expo-iap logs a
  console.error (LogBox toast in debug).
