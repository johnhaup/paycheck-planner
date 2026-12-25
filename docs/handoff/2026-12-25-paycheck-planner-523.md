# #523 A link with an invalid pay date crashes the app

## What changed

- `src/utils/payDates.ts`: `isLocalDate(value)`, true only for a real calendar day written
  YYYY-MM-DD (`abc`, `2026-12-25\`, `2026-13-45`, `2026-02-30`, a repeated param's array: all false).
- `src/components/InvalidLink.tsx`: what a sheet renders when its link points at nothing. It closes
  the sheet (`router.back()`), or goes to Paychecks when nothing is under it (link started the app).
- `app/move-bill.tsx`, `app/expense-amount.tsx`, `app/paycheck-amount.tsx` render `InvalidLink`
  before they format anything: pay date not a date, unknown `sourceId`, unknown `expenseId`
  (expense-amount), a `dueDate` that is not a date (expense-amount), or no paycheck of that source
  on that day (move-bill, as before: `item` undefined). The amount sheets no longer have the
  "Income source" / "Expense" fallback titles: without a source or bill they do not open, so Save
  can no longer write an override or assignment for an id or date that does not exist.
- `paycheck-planner://paycheck-amount` with no params used to open an empty sheet; it closes too.

## Verified

- `bun run typecheck`, `bun run lint`, `bun run test` (260 pass, new `isLocalDate` test).
- iOS 27 simulator `Runner 1`, dev build on Metro, sample data, links with `simctl openurl`:
  14 invalid links (3 sheets x `abc`, `2026-12-25%5C`, `2026-13-45`, unknown source, unknown
  expense, no params): no red box, Paychecks unchanged with its large title, same pid. An invalid
  link from the Expenses tab and over Settings left that screen as it was.
- Valid links open all three sheets, dark and light; Move a bill moved both Dec 15 bills and then
  showed its empty state.

## Not verified

- A cold start through an invalid link (the `router.replace("/")` branch): a dev build cold-starts
  into the dev launcher. Android Release (where the crash was found) is the runner's Android check.

## Lessons

- `<Redirect href="/" />` (as `app/demo.tsx`) from a sheet remounts the tabs: Paychecks came back
  blank for a moment with its large title collapsed. Close the sheet instead.
- The first `simctl openurl` raises iOS's "Open in Paycheck Planner?"; Maestro can tap `Open`.
- Maestro `takeScreenshot` refuses an absolute path outside its output folder: the whole flow stops there.
