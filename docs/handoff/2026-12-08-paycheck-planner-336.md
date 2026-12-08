# #336 Duo unfolded: Mark all paid squeezed payee and date (de)

**Cause:** the embedded `MarkAllPaidButton` (in `PayDateSummary`'s first row, beside the list on the unfolded Duo)
had only `flexShrink: 1` and a one-line text, so a long translation kept its full width and the payee and date
column broke mid-word.

**Change:** `MarkAllPaidButton.tsx`: embedded button `maxWidth: "40%"` of the summary row (same share as
`HEADER_BUTTON_MAX_WIDTH_RATIO` in the nav bar), text up to 2 lines, centred, still shrinking to 0.7.
The navigation-bar variant and standard iPhones do not render the embedded button, so they are untouched.

**Verified:** Duo simulator (iOS 27.1, unfolded upright, de-DE, demo data) via duoctl: Brightline Co. and Mesa
Health headers show "Freitag, 11. Dezember" / "Dienstag, 15. Dezember" wrapped on word breaks; "Alle als bezahlt
markieren" on two lines at the right. tsc and lint clean.

**Not verified:** ml and ta (same 40% cap applies, longer strings only wrap/shrink more), `bun store:screenshots:duo de-DE`
re-capture (left for the #327 all-locale capture).

**Pitfall:** `Duo Runner 1` can already exist from an earlier job; `simctl list devices | grep -i duo` first.
