# paycheck-planner-505: a refused field that already has focus scrolls into view

## What changed and why
- `src/utils/revealField.ts` (new): measures the field in the scroll content and in the window, and when
  its top is above the scroll view's visible top (plus 40pt for its label) scrolls it to just under
  that top. `topInset` is the part of the scroll view a see-through header covers.
- `refuse` in `app/expense-form.tsx` and `app/income-form.tsx`: a field without focus is focused as
  before (the keyboard-aware scroll view follows it); a field that already has focus is revealed.
- The Expense form passes `useHeaderHeight()` (from `expo-router/react-navigation`) on iOS, where its
  header is see-through (HAU-716); the Income form's header is opaque, so 0.
- Why not `assureFocusedInputVisible()`: tried first, it did nothing. keyboard-controller 1.22.7 only
  scrolls up when the field's bottom is above the scroll view's own top (`point < scrollViewPageY`),
  and the Expense form's scroll view runs under the header, so a field behind the header counts as visible.

## Verified (Runner 1, iOS 27.0, dev build on Metro, sample data, mock-store Pro)
- Expense > Set-aside, Vacation / 50 / goal 0 with the cursor in the goal field, swiped to the bottom,
  Add set-aside. Before the change the form stayed at the bottom (message behind the header). After:
  "Savings goal (optional)", the red field and "Enter a valid goal amount." sit under the header.
  Dark and Light.
- Same with the cursor moved to Amount first (goal without focus): the goal field takes focus and it
  and its message are in view, as before (its label is behind the header; unchanged behaviour).
- Income > Add income source, cursor in the empty Name field, swiped to the bottom, Add income source:
  the form scrolls back to Name with "Name is required." under it. Dark.
- `bun run typecheck`, `bun run lint`, `bun run test` (226 pass).

## Not verified
- Android (Mac job). `revealField` is plain `measureLayout` / `measureInWindow` / `scrollTo` with inset 0.
- No Maestro step added: the case needs swipes with the keyboard up, which the gate notes call flaky.

## Pitfall
- keyboard-controller treats anything inside the scroll view's frame as visible, also behind a
  see-through header. `assureFocusedInputVisible()` will not bring such a field out.
