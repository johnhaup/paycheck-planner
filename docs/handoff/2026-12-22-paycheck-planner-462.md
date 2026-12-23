# iOS check of the Welcome crossfade alignment · #462

No code change. Checks #460 (commit 7278c46, on this branch's base c005415) on `Runner 1`
(iPhone, iOS 27, Debug dev build on Metro). Typecheck, lint and 214 tests pass.

Four `simctl io recordVideo` recordings, each from `clearState`: Try with sample data in Dark
and Light, then Add income source → Payroll, $1,500, Weekly → save in Dark and Light. Every
source frame was read (55 to 219 per recording), on contact sheets and by measuring the pixel
rows of Welcome's green button in each frame (1206×2622).

| Recording | Button top row, first frame → last frame it shows | Result |
| --- | --- | --- |
| Sample, Dark | 1450 → 1450 (34 frames) | stays put, dims, cross-fades |
| Sample, Light | 1450 → 1450 (29 frames) | same |
| Payroll, Dark | 1450 → 1450, also as the form sheet slides off | same |
| Payroll, Light | 1450 → 1450, also as the form sheet slides off | same |

- Welcome dims in place (about 0.4 opacity), holds while the list mounts, then fades as the
  chart and cards fade in over it. No frame moves the copy; the handoff from the original to
  the overlay copy is not visible.
- One set of buttons in every frame; no frame without either Welcome or the list.
- In the last two faint frames the measured top reads 1452 to 1456: the threshold on a button
  at under 10% opacity, not movement (the bottom edge does not move with it).
- Large title after the crossfade, both themes: a scroll collapses "Paychecks" into the bar,
  a second one collapses the chart into the pinned month pills.

Rows: sample Dark, sample Light, Payroll Dark, Payroll Light. Columns: start, dimmed (form
open for Payroll), three steps of the crossfade, settled.
![Frames of the four transitions](462/frames.jpg)
Light then Dark: at rest, title collapsed, chart collapsed into pills.
![Large title collapsing](462/title.jpg)

Not part of this ticket: the sample-data toast covers the large title while it is up.

Pitfalls: `simctl` videos are variable frame rate, so `ffmpeg ... %04d.jpg` stops after a few
frames ("Invalid pts"); use the `tile` filter or `-fps_mode cfr -r 60`. In a zsh script do not
name a loop variable `path`: it replaces `PATH`.
