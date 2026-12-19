# paycheck-planner-431: ask in the app's own sheet, not the system alert

## What changed
- `@johnhaup/app-kit` `#v0.4.9` → `#v0.5.1` (0.5.0 is app-kit-18's `ask`; 0.5.1 swaps the side insets under RTL;
  also brings the tour's 0.4.10 scrollbar fix that paycheck-planner-429 was to pin).
- `src/components/AppAskProvider.tsx` draws the sheet: `modalBackground` surface, card radius, `AppText` title/body
  styles (`appTextStyle`, new export), `AppButton` per role: main → primary, plain → outline, destructive →
  destructive, cancel → new `quiet` variant (no fill, no border, secondary label). testIDs `askChoice-<role>`.
  One at the root (around the TourProvider, so a question sits above the tour), one in `app/settings/_layout.tsx`.
- `src/services/ask.ts`: `ask` (dismisses the keyboard first), `tell` (OK only, not dismissable by a tap outside, as
  the alert was not), `confirmDestructive`. New string `common.ok` in all 45 locales.
- Converted: Sort (now all three orders + Cancel on both platforms), Restore and Erase confirmations, sync Merge and
  Delete-copy, notifications-denied (OK), every "Couldn't open link" (OK). `AppButton` now has `accessibilityRole`.
- ESLint `no-restricted-imports` blocks `Alert` and `ActionSheetIOS` from react-native; CLAUDE.md has the rule.
- Maestro: expenses cancels Sort by a tap above the sheet, then picks; settings taps `askChoice-destructive` /
  `askChoice-cancel` and waits on `"<title>\\?.*"`.

## Verified (Runner 1, iPhone 17 Pro iOS 27.0, dev build on Metro)
- typecheck, lint, test (147) pass; `.maestro/qa/expenses.yaml` and `settings.yaml` pass on the dev build. Scratch flows: Sort / Erase / OK-only in dark and light; a scrim tap cancels Sort,
  does not close OK-only; XXXL; Arabic device language (RTL); unfolded iPhone Duo (iOS 27.1, on its side: 520 pt wide,
  centred, clear of the status column); accessibility tree while up holds only the sheet (tabs hidden).
- Motion from a screen recording: rises with the scrim fading in, falls ease-in, no flash before the rise.

## Pitfalls
- Maestro: the title and message are ONE accessibility element ("Title?, message"): match `"Title\\?.*"`, never the
  bare title (its `?` is regex too). The scrim is not in the hierarchy: tap it with `point:`.
- After `bun install` changes a git dependency, the running Metro kept the old package (`ask` not found). Touching the
  package's files (`find node_modules/@johnhaup/app-kit -type f -exec touch {} +`) made Metro pick it up.

## Follow-ups
- Android check filed: paycheck-planner-432 (`--android --after paycheck-planner-431`).
- Not checked: Reduce Motion cross-fade, real VoiceOver speech (tree only), iPad (app is iPhone only).
