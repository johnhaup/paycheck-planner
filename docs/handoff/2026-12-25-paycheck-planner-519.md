# paycheck-planner-519: expense form split and inline props (2026-12-25)

No behaviour change. `app/expense-form.tsx` was 624 lines and broke the shared React Native rules.

## What changed
- `app/expense-form.tsx` is the route only (16 lines): reads `id`, renders `ExpenseForm` and `KeyboardBackdrop`.
- `src/components/expenseForm/index.tsx` (291 lines) is the form: state, save, layout. Ordered hooks,
  callbacks, derived values, return.
- `src/components/expenseForm/useExpenseSchedule.ts`: everything derived from the choices (schedule in
  effect, `hasDueDay`, `isTwoWeeks`, start options, slot). It is a hook so the form can call it before its
  callbacks: `handleSave` depends on those values, and a plain derived value cannot sit above a callback
  that lists it in its deps.
- `src/components/expenseForm/components/`: `DetailFields` (kind, name, amount, goal/link), `TextField`
  (one input: its ref and `onChangeText` are `useCallback`s keyed by field), `FormSection` (label, hint),
  `ChipSection`, `LinkedSourceSection`, `HowOftenSection`, `NextDueDateSection`, `StartSection`
  (Starting with / First month), `WhichPaycheckSection`. `IconPicker` and `PaycheckPicker` moved in here
  (`app/move-bill.tsx` imports the picker from the new path).
- The five text values are one `values` state (`Record<field, string>`) with one `handleChangeField`.
- `src/utils/expenseForm.ts`: `checkExpenseForm`, the save's validation as a pure function (same order
  and messages as before), with `expenseForm.test.ts`.
- `src/utils/normalizeLink.ts`: `normalizeLink` moved out of `links.ts`, which imports React Native and
  Expo modules and so cannot be loaded in `bun test`.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (259 pass).
- `.maestro/qa/expenses.yaml` passes on Runner 1 (iPhone, iOS 27.0, dev build on Metro).
- Screenshots in Dark and Light of: new form, payee error under the field, editing Internet (top),
  Monthly with Which paycheck, Every other paycheck with Starting with, Every 2 weeks with Next due date
  (due day hidden), Every 3 months with First month and Which paycheck. All as on `main`.
- Not seen on device: the set-aside form (Pro only; goal field and hint). Same `TextField`/`FormSection`.

## Pitfalls
- Section `key`s (`goal`, `link`, `due-day`, `next-due-date`) sit on the section component, not inside it:
  they keep the swap between two sections an exit and an enter for `AppFormSection`'s layout animation.
- A scratch Maestro flow that swipes down twice in this sheet dismisses it; tap Close as `optional`.
