# paycheck-planner-261: Payment link accepts any text

Source: PrimeTestLab report 11264, M-01. Confirmed on main: `normalizeLink` put `https://` in
front of any text, so "pay online" saved as `https://pay online` and opened a browser error page.

## What changed
- `src/utils/links.ts`: `normalizeLink` now returns `undefined` for text that cannot be a link.
  Accepted: a bare web address (host with a dot and a letters-only TLD, optional port, path,
  query or fragment) gets `https://`; `http(s)://` plus such a host is kept; any other
  `scheme:rest` with no spaces (tel:, mailto:, app links) is kept as typed, because
  `openPaymentLink` hands those to the system. Rejected: spaces, no dot ("payonline"),
  `https://localhost`, bare IPs. Empty is still `undefined` (no link).
- `app/expense-form.tsx`: new `link` field in the form's error set. A non-empty link that
  `normalizeLink` refuses shows `expenses.form.invalidLink` under the field (the same
  `refuse()` path as payee/amount/goal/due day, HAU-700) and does not save; typing clears it.
  Add and Edit share the form, so both get it.
- `expenses.form.invalidLink` ("Enter a web address, like example.com/pay.") in all 45 locales,
  translated by the engineer agent.

## Verified (Runner 1, iOS 27.0, dev build on Metro; scratch Maestro flows, not committed)
- Add: "pay online" shows the field error, nothing saved; "citypower.com/pay" saves, the link
  icon opens the browser sheet at citypower.com (the domain does not resolve, which is fine).
- Edit: stored value reads `https://citypower.com/pay`; invalid text shows the error; "example.org/bill"
  is saved as `https://example.org/bill`; clearing the field saves with no link icon.
- Dark and light screenshots of the error. `bunx tsc --noEmit`, `bun run lint` clean;
  `.maestro/qa/expenses.yaml` passed.

## Follow-ups / pitfalls
- Links saved before this fix (e.g. "pay online") stay as they are until the bill is edited; the
  edit form then asks for a real address. Tapping one shows the existing "could not open" alert.
- Android not checked on this Mac (same JS path; the error UI is the shared `AppInput`).
- Maestro: on iOS the expense row's text element centres on the link icon, so `tapOn: "C City Power.*"`
  opens the browser, not the form; and taps never reach the SFSafariViewController sheet, so close
  it with a swipe down from the top.
