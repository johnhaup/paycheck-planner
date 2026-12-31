# Paychecks scroll and spotlight polish (#561)

Recorded the sample budget (free tier, Dec/Jan) before and after on Runner 1 (iPhone 17 Pro, iOS 27,
dev build): slow drag, fling, reverse, month tap, interrupted glide, tour replay from a scrolled list.
Three things were wrong, all fixed in `usePaycheckScroll` (the shared scroll model) and its two users:

- **A finger on the list did not stop an app-run glide** (tapped month, Today, settle, the tour's way to
  the top): only a drag did, some points later. The list now gets `onTouchStart`/`onTouchEnd`; touch down
  stops the glide, and a lift without a drag settles a header left part way. Seen with the glide slowed
  to 3 s as a local probe (reverted): before it ran on under a held finger, after it stops and the pill
  returns to the month on screen.
- **The header named the old month while the tour's glide to the top ran**: the tour started on
  "January · $6,353" counting down to December's amount under the spotlight. The header now names the
  month any app-run glide is going to (`glideMonth`), so the amount has settled when the highlight lands.
- **Reduce Motion: the jump to the top landed 53 pt past it** (iOS brings the large title out after the
  single jump), so the tour replay never started from a scrolled list and Today left the title low. A
  glide to a row now lands held at its target (`anchor`), as the opening position is, until dragged.

No change to the tour itself (app-kit), its steps or copy; the Scheduled appearance step is as in #560.

Verified on Runner 1: typecheck, lint, 291 tests. Dark: scroll and month-tap recordings unchanged in
feel; tour replay from January, Next ×4 and Done, Next then Skip, Settings tour (Appearance/Scheduled
step) and its Skip. Each highlight lands before its card fades in. Light + Reduce Motion (app relaunched):
replay from January starts at the top, steps cross-fade, month taps jump, a drag releases the hold.
Maestro `smoke` and `paychecks` pass on the dev build.

`paychecks.yaml` failed on `main` too today: on a Mesa payday the nearest Mesa Health card is just above
the screen and Maestro tapped at y −28. The step now taps the selected month first.

Not verified: Android (linked task), a real finger (the simulator's touches are synthetic), Pro's
twelve months. No unit test: the changes are worklet wiring with no pure logic to assert.

Pitfalls:
- Reanimated reads Reduce Motion at launch. Relaunch after `axe settings set --reduce-motion on`.
- AXe runs one command at a time; a touch cannot land inside a 300 ms glide. Slow the glide to probe.
- "Show tips again" also resets Settings' tour, and the first Maestro swipe after a relaunch may not
  scroll: check the recording really starts scrolled.
