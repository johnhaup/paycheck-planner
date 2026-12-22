# Android Paychecks shortfall · #463

API 35 runner Release on main d85c5e3, containing 2951483. No app change.
Try with sample data created the upcoming $1,980 Brightline paychecks.
In Expenses tap the Internet amount, change $70 to $3,000, update and
immediately tap Paychecks. Repeat back to $70. No Pro needed.
The header points to the other month's shortfall first (Jan 22, $1,879).

Light and Dark both faded the warning in and out as the chart glided.
The current-month dot moved between y=547 and 589 through intermediate
positions in the 540×1200 recordings. With all three Android animation scales
at zero and a cold launch in each theme, the warning and chart changed
immediately both ways. The outgoing form still crossfades over the header.
No issue found. Typecheck, lint and 211 tests passed.

Rows 1–4 show normal motion, rows 5–8 Remove animations. Each group shows
Light raise/lower then Dark raise/lower. Column one is the matching settled
starting state, followed by four frames from the edit recording.

![Paychecks header in Light and Dark with and without motion](463/frames.jpg)
