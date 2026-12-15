# paycheck-planner-355: One-time form suggests recent payees and amounts

## What changed
- `src/utils/recentOneTimeExpenses.ts`: `filterRecentByPayee(recents, text, limit = 5)`, payees
  containing the trimmed, lower-cased text, same order, over the whole list. Tests in `.test.ts`.
- `OneTimeExpenseForm`: under Payee, a horizontal `ScrollView` of `AppChip`s "Payee · $amount" from
  `getRecentOneTimeExpenses` (same order as the Recent section) filtered by the typed payee. A tap sets
  Payee and Amount (`String(amount)`, as `expense-form` prefills) and focuses Amount; it adds nothing.
  No chips row (and no margin) when nothing matches or there is no history. Free. No new strings.
- Motion: the row fades in and out (`FADE_ENTERING`/`FADE_EXITING`). Amount and the buttons sit in one
  `Animated.View` with `LAYOUT_SPRING`, so they glide when the row comes and goes. Chips inside swap
  without animation (filtering, HAU-458).
- Keyboard: Amount's `onLayout` y is now relative to that wrapper, so `reportOffset` adds the
  wrapper's y (`lowerTop`). `PayDateDetail` and its keyboard props are unchanged.
- `.maestro/qa/paychecks.yaml`: the #354 Recent steps now use the sample data's Car Registration, so
  Haircut stays off the Mesa paycheck for the chip steps (zz hides it, hai shows it, tap, 30 to 35, Add).

## Verified (Runner 1, iOS 27, Debug on Metro, sample data)
- `paychecks.yaml` passes end to end; its screenshot shows Haircut / 35 with the number pad up.
- Scratch flows with real key taps: on open the row is shown and Cancel/Add sit above the keyboard;
  "z" hides the row and the card shrinks; delete brings it back; chip tap keeps the keyboard (number
  pad), caret in Amount, nothing added. Same in Arabic (first chip at the right, row cut at the left),
  XXXL and AccessibilityXXXL (chips one line, readable, row scrolls), Light, and the empty state
  (Brightline paycheck with every past payee on it: no row).
- `bunx tsc --noEmit`, `bun run lint`, `bun test` clean.

## Not verified
- Android and the fold (no emulator on this Mac; filed as #386); the Release-build run of the flow (the gate runs it).

## Pitfalls
- At XXXL `scrollUntilVisible` never finds "Add one-time expense" (the button wraps); swipe, then tap.
- The chips ScrollView sets its own `keyboardShouldPersistTaps="handled"`: a nested ScrollView does not take the list's.
