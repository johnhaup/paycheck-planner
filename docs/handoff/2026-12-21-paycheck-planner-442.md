# Paychecks tour · #442

Removed the 700 ms wait. A UI-thread reaction requests the top once when needed.
The spotlight waits for a visible header, completed fade, idle glide and offset within
half a point of the measured top. Already there skips the glide. A drag that interrupts
the glide leaves tips pending until the list returns to the top. Sample toast timing is unchanged.

Typecheck, lint and 152 tests passed. Three cover missing measurements, zero and negative
resting offsets, rounding, and the glide finishing before the final scroll event.

Runner 1, iOS 27, Maestro on Metro. Fresh sample data put step one around the amount.
From a scrolled list, Settings → Show tips again returned to the expanded header before
the outline appeared (checked recording frame by frame). Replay at the top also worked.
Erase returned to Welcome. Both appearances showed aligned amount, card and chart cutouts.

![Dark and light Welcome, list before replay, then the first three steps](442/tour.jpg)

Android verification is tracked in #451. Existing Welcome animation and inline styles
are tracked separately in #448 and #449.
