# paycheck-planner-434: bottom buttons float over the scroll with a fade (2026-12-20)

## What changed
- New `src/components/AppFloatingBar.tsx`: `AppFloatingBar` (absolute at the bottom of its parent, a 32 pt
  `modalBackgroundClear` → `modalBackground` fade that takes no touches, then a solid body with the controls,
  `LAYOUT_SPRING` so it grows upward when its controls change) and `useFloatingBar()` (measured width/height,
  `contentPadding` = height + 8 for the list, `scrollIndicatorInsets` = height). Built from the paywall footer.
- Screens on it: the paywall (its footer is now the component; wide-window column placement kept), `AmountSheet`
  (expense-amount, paycheck-amount), `app/move-bill.tsx`, `app/feature-request.tsx`. In the three form sheets the
  container lost its bottom padding; the bar carries it (gutter on iOS, `useBottomPadding` on Android), so the
  scroll runs to the sheet's bottom edge. The `collapsable={false}` body and empty first view stay (HAU-311).
  The keyboard cap (`maxHeight` = window − keyboard − top inset) is unchanged, so the bar still rides above it.

## Screens checked
- Changed: paywall, bill amount, pay amount, Move a bill, Request a feature.
- Left: income form, expense form, What's New: the save/Done button is the last thing in the scroll, not pinned.
  Paychecks/Income/Expenses tabs: only `AppFab` (a round button, not a bar; the list already pads for it) and
  the tab bar (out of scope). Pay date detail: Mark all paid is a header button; the one-time form's buttons are
  inline. Settings, Language, Currency: no bottom control. Date picker: does not scroll. The ask sheet
  (app-kit `AskSheet`): its choices scroll with the message, nothing pinned; it lives in app-kit.

## Verified (Runner 1, iPhone 17 Pro iOS 27.0, dev build on Metro; scratch Maestro flows, screenshots read)
- typecheck, lint, test (147) pass; `.maestro/qa/` result is in the PR.
- Dark XXXL: paywall (last row clear of Buy/Restore, unlocked Done), pay and bill amount sheets, Move a bill (fits).
- Dark AX-XXXL: Move a bill chips scroll under Move and fade out, end of list clear; amount sheet keeps Save above
  the number pad; Request a feature keeps Send above the keyboard.
- Light, default size: paywall, Request a feature (typed text, Send above keyboard), Move a bill: same spacing as main.
- iPhone Duo (iOS 27.1) unfolded: paywall keeps its two columns, purchase controls pinned in the second. The form
  sheets were not opened on the Duo (Maestro does not run there; duoctl scrolling in Settings did not reach the row).
- Not checked: VoiceOver by ear (the bar is after the list in the tree, and the list's padding lets every row scroll
  above the bar, so swipe order reaches the last row first).

## Follow-ups / pitfalls
- A fit-to-contents sheet's height now includes the bar's measured height via the list padding; the first frame
  has no padding, hidden by the sheet's opening slide.
- Android (edge to edge, nav bar, keyboard, fold AVD) not checked here: filed as paycheck-planner-436.
