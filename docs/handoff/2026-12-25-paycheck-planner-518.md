# #518 Bill due every two weeks: "Every 2 weeks" in How often (2026-12-25)

## What changed and why
- `LinkSchedule` gets `"every-2-weeks"`; `repeatStart` holds one of its due dates. Due every 14 days
  in both directions; each due date sits on the linked source's last paycheck on or before it
  (`getTwoWeekDueDates`, `getTwoWeekPaycheckDate`, `isEveryTwoWeeks` in `src/utils/payDates.ts`).
  `getMonthlyCost` counts 26 a year. A due day still wins; set-asides and unlinked bills never get it.
- A paycheck can carry the bill twice, so `ExpenseAssignment.dueDate` (column `due_date`, migration 2,
  `SCHEMA_VERSION` 2) names the occurrence. Rows without it behave as before. `billKey(expenseId,
  dueDate)` is the row's identity everywhere (`src/utils/paycheckBills.ts`).
- One rule: a row with `dueDate` counts only while the bill is every 2 weeks and that date is on its
  14-day grid (`isLiveAssignment`). Back to Monthly hides the rows (data kept), Undo or switching back
  shows them again. An occurrence with a row lives where the row is, so a move needs no skip marker.
- `getPaycheckBills` now returns `{ bills, assignedByKey, unpaid }`; `markPaid` takes `BillRef[]`;
  `assignExpense`, `moveExpense`, the row handlers and the `/expense-amount`, `/move-bill` params
  carry `dueDate`. A stranded occurrence follows a pay schedule change to its new natural paycheck.
- Form: chip after Every other paycheck, "Next due date" (`AppDatePicker`) with a hint, due day
  hidden while chosen. Leaving the schedule on save shows "Schedule changed for <payee>" with Undo.
- Rows show "Due Jan 9"; Expenses shows "every 2 weeks" and the next due date; CSV too.
- 5 strings in all 45 locales (machine-written, phrased after each locale's `dueDayHint`).
- `.maestro/qa/expenses.yaml`: three steps in the QA Water form (chip, "Next due date", due day gone),
  not saved, so the totals the flow asserts later are untouched. The plan asked for these.

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (255 pass; new tests in payDates, paycheckBills,
  store, db/budget, db/migrations).
- Runner 1, iOS 27, dev build, sample data, Pro on the mock store: Car loan $100 on Mesa Health
  (semi-monthly) due Dec 31: Dec 30 shows it twice (Due Dec 31, Due Jan 14), $187.15 left; one paid,
  one at $80, one moved to Dec 25, all kept after relaunch; Expenses "every 2 weeks", total +$216.67;
  Monthly + Undo and without Undo; Brightline (bi-weekly) once per paycheck. Dark, Light, XXXL, Arabic.
  Device database set back to version 1 and relaunched: migrated, earlier paid marks intact.
  `expenses.yaml` passes.

## Follow-ups and pitfalls
- Not run: two devices syncing across schema versions 1 and 2 (needs the CloudSync Test simulator);
  the plan read the sync library as holding the older device until it updates.
- A row without `dueDate` on an every-2-weeks bill (added by hand from Available, or left from before
  the schedule was chosen) is an extra row beside the due-date rows. Accepted.
- Changing the next due date off the old grid hides earlier paid marks (kept in the data). Accepted.
- Hermes: do not use `Map.groupBy` in app code. Maestro: `tapOn` by label with `index` counts
  off-screen cards above (Pro shows past paychecks); a point with a fraction ("38.5%") crashes Maestro.
- Filed the form's existing rule violations (600 lines, inline refs) as its own cleanup ticket.
