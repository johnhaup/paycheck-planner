# Softer dark mode · paycheck-planner-440

- Lifted the slate ramp, muted labels, income tiles and controls. Sheet and fade share RGB. Toast and tour cards sit above sheets.
- App-kit v0.6.0 adds the green outline and card border for both dark tours. The 72% tour dim uses #080C13. Black shadows and light appearance stay unchanged.
- WCAG ratios on the card are 11.09 primary, 7.69 secondary, 5.92 muted and 1.56 divider. Card against screen is 1.25.
- The first lit area against the dimmed screen is only 1.14, so preserve the outline (10.65). The tour card measures 1.73.
- Typecheck, lint and 149 tests passed. New palette tests guard contrast, including income tiles.

## Runner 1 · iOS 27 · dev build on Metro

Each row shows Paychecks with sample data, the Settings sheet and Paychecks step one, in that order.
Use Settings → Show tips again to replay. Also checked the empty welcome screen and the Notifications spotlight in Settings.

| Appearance | Before (943eaaa) | After |
| --- | --- | --- |
| Dark | ![Dark before](440/before-dark.png) | ![Dark after](440/after-dark.png) |
| Light | ![Light before](440/before-light.png) | ![Light after](440/after-light.png) |

- Metro can retain the old compiled tour after bun install. Check the outline on device and restart the worktree Metro if missing. Touching build/tour alone did not refresh it here.
- Android comparisons are assigned to #443 on Linux. The existing Paychecks tour scroll timer is tracked in #442.
