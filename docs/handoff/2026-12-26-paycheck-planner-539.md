# Paychecks tour instructions

Pinned App Kit v0.8.6 (93866a1) and enabled revealAfterGlide on the root
Paychecks TourProvider. The motion config uses a 350 ms spring, a 150 ms
fade and a 0.96 press scale.

Typecheck, lint and all 278 tests passed. On Runner 1, loaded the sample
budget and replayed via Settings → Show tips again. Inspected changed
frames from both Light-mode AXe recordings (requested 10 fps). The outgoing
card faded out before the glide. The new instructions appeared after the
spotlight reached the paycheck (1 → 2) and month chart (2 → 3). The card
faded in at its final position, above the paycheck and below the chart.

- [Next from step 1](539/next-from-1.mp4)
- [Next from step 2](539/next-from-2.mp4)
- [Screenshots](539/screens.jpg) show the empty welcome screen, Light
  selected in Settings, Light steps 1 and 3, and Dark steps 2 and 3.

AXe reported about 8–9 captured frames per second despite the 10 fps setting.
