# Pay date shortfall · #458

PayDateSummary now shares the hero count. Show the localized shortfall only once
the negative balance is displayed and settled. Drop the warning immediately on
reversal so an exiting fade cannot leave stale text. Keep the independent assigned count.

Android API 35 Release on runner, sample data → Skip → Brightline Co. → Rent plus.
Before, video showed $86.46 left alongside Short by $767.00. After, frame review
showed no warning at $74.41 or −$766.92. It faded in at −$767 with $2,747 assigned.
Rent minus cleared the warning before counting back to $883 with $1,097 assigned.
With all three motion scales zero and a cold launch both directions used a plain
fade between endpoints, with no intermediate numbers or conflicting warning.
Read the recording rather than the accessibility label, which reports the target.

Typecheck, lint and 206 tests passed including two new settlement tests.
Separate monthly ShortfallLine animation issue filed as #459.
