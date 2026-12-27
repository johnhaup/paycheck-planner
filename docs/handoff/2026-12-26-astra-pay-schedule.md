# Stop damaged schedules from hanging Paychecks

An empty semi-monthly day list could pass Restore, persist and keep the paycheck
generator moving through months forever. Income also threw while formatting the dates.
`src/utils/backup.ts` now checks each income schedule with `hasPaySchedule` in
`src/utils/payDates.ts`. Version 1 still accepts omitted, equal and reversed days.

For a damaged source already on disk, Paychecks skips its dates and Income leaves
the row editable but excludes it from totals and next payday. Reading changes no data.
If a hidden semi-monthly first pay date is invalid, an explicit save uses today as for
a new source. Existing valid dates remain unchanged. No other entity or write path changed.

The picker and schedule description tests failed before the fix. All 283 Bun tests,
typecheck, lint and diff checks passed. A separate SQLite probe saved an empty pair,
reloaded, verified the unaffected monthly paycheck, corrected the pair and reloaded.
December income was 336 as expected (90 plus two 123 paychecks).

Device checks remain open for Restore refusal, Income editing and an all-invalid budget.
