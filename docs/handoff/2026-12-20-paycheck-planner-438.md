# Money counts on the UI thread · paycheck-planner-438

- One Reanimated progress per line drives non-editable, touch-through text inputs. JS samples the currency
  pattern once per locale, currency and cents setting. Worklets format the intermediate values.
- React keeps the exact resting AppText and final accessibility labels. A new target interrupts from the
  current value. Unfocused updates snap. The single frame check in afterCounts only gates deferred list work.
- The hero measures tabular widths for both signs because the input can measure the previous digits for a frame.
  Card labels reserve the wider endpoint. Extremely long fitted amounts can still clip during a standard-size count.
- Reduce Motion fades. So do fitted amounts at accessibility sizes and heroes with RTL marks.
- Fold job: the 2026-11-21 Motion rules decision is current again. The old JS frame loop in features.md is historical.

## Verification
- Typecheck, lint and 199 tests passed. Formatter parity covers every translation plus native digits, decimal
  commas, Indian grouping, five currencies, signs, Hide cents and the hero split.
- Runner 1, iOS 27 dev build on Metro. All six Maestro QA flows passed. Reviewed light and dark sample
  Paychecks, Brightline detail, Income and Expenses, and dark empty tabs. Totals and empty actions were intact.
- Sample data → Brightline → Add Rent. Stepped the recording from $883 to −$767. Assigned moved with the
  balance. Reduce Motion faded directly between endpoints. Back → Rent amount → save $456 counted to $427.
- A temporary render probe logged a 500 ms JS block and no per-frame React renders on the card.
  Pay date's timer fired late. Variable-rate simulator capture under load did not prove the first frame
  after touch or sustained 60 fps. Probes removed.
- German decimal comma, Arabic RTL, Bengali (Latin digits on this device), default, XXXL and AX-XXXL
  Paychecks screenshots showed intact amounts and wrapping. Native digits tested in Bun only.
- Final labels, shared line progress and hidden-tab deferral checked in code. No mid-count VoiceOver check,
  separate delete-and-switch run or exhaustive locale × size video sweep. Android follow-up #447.
