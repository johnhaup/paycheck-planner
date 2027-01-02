# Show overdue bills on paychecks (#572)

Paycheck cards and Pay date detail add a localized “Overdue” after the displayed
date of an unpaid bill when that date precedes today in the local calendar.
Monthly due days use the paycheck’s month and clamp to its last day.

Runner 1 on iOS 27, Debug/Metro. The device was on January 1, so the synthetic
fixture used that day’s paycheck with December 31, January 1 and January 2 due
dates and one undated bill. Dark and light screenshots on both screens showed
only the December 31 bill labeled. Paid screenshots kept its date and cleared
the status. Toggling it back restored the status. All four amounts ($11, $22,
$33, $44) and the $1,870 balance matched. Empty captures showed the Paychecks
welcome and the unassigned Pay date detail.

`.maestro/qa/paychecks.yaml` passed end to end after restoring the simulator’s
software keyboard defaults per the QA guide. Its ticket-tagged assertion covers
the ordinary labels on undated rows. Typecheck, lint and 315 unit tests passed.
