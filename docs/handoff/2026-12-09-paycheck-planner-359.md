# paycheck-planner-359: Move a bill keeps Move above the navigation bar at large text (Android)

## What changed and why
- `app/move-bill.tsx`: the sheet body is capped at window − top inset − spacing.lg (the same cap as
  `AmountSheet` and `app/feature-request.tsx`). Heading, bill chips and paycheck chips are in a `ScrollView`;
  Move is pinned below it. Before, at font scale 1.3 the chips (one per row) were taller than the screen,
  the `fitToContents` sheet opened full height without scrolling, and Move sat under the navigation bar.
- Same structure as AmountSheet: body never flattened (`collapsable={false}`) and an empty view ahead of
  the ScrollView, so iOS react-native-screens does not resize the scroll view to the whole sheet.
- Other `sheetOptions` sheets: `expense-amount`, `paycheck-amount` (AmountSheet) and `feature-request`
  already have the cap; `date-picker` is never opened on Android (AppDatePicker uses the native dialog).

## Verified
- `bunx tsc --noEmit`, `bun run lint` clean.
- Release APK (x86_64, sample data, free tier) on the `runner` AVD (API 35, 1080x2400), px at 2.625 density:
  - 1.3, 3-button: Move 2092–2230 vs nav bar top ≈2274; chips scroll to Fri, Feb 5; picked Feb 5, Move closed
    the sheet, toast "Moved Car Registration to Fri, Feb 5", Dec 11 left updated.
  - 2.0, 3-button: Move ends ≈2230, moved Internet to Dec 15. 2.0 and 1.3 gesture nav: Move ends ≈2295, handle
    ≈2370; 1.3 gesture with the issue's case (Mesa Health Dec 15, 4 bills + 8 paychecks): content scrolls, Move works.
  - 1.0, 3-button: sheet hugs its content at partial height, chips two per row, Move ≈2230, as on main.
  - Request a feature at 1.3: Send above the keyboard (already capped since #235).
- Amount sheets not reopened here (Pro; mock store is iOS only): same cap, verified at 2.0 in #290.
- iOS not run (Linux machine). The cap does not bind at standard sizes; at XXXL the chips scroll under a pinned Move.

## Pitfalls
- Gesture nav on the AVD: `adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural`
  (`...threebutton` to go back).
- Do not run prettier on this repo: it has no config and reformats whole files.
