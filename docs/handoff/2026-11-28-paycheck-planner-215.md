# paycheck-planner-215: paywall footer fades and springs instead of swapping in one frame (2026-11-28)

## What changed and why
- `AppButton` has a `loading` prop: a spinner sits in place of the label, in the same frame, and
  the label fades in (`FADE`) when it turns false. Taps are ignored while loading, with no dim. The
  spinner is hidden from accessibility once stopped, or Maestro and VoiceOver read
  "Buy for $2.99, Progress halted".
- Paywall: the price loads inside Buy (no spinner row above it any more), so Buy's frame does not
  change when the price arrives. Only a failed price adds the "Couldn't reach the store / Try again" row.
- Every piece of the pinned footer is a `FooterPart` (fade in/out with `FADE_ENTERING` /
  `FADE_EXITING`, `LAYOUT_SPRING`), and the absolute footer itself has `layout={LAYOUT_SPRING}`.
  The footer grows upward from the bottom, so the footer's frame and the parts inside it both
  have to spring: on screen their two movements cancel for the parts below the change.
- The title and tagline are keyed on `isPro` and cross-fade; the feature list springs when the
  tagline's height changes. The screen is wrapped in `LayoutAnimationConfig skipEntering skipExiting`.
- `motion.ts`: `FADE_ENTERING` / `FADE_EXITING`, fades with `ReduceMotion.Never` (`ROW_ENTERING`
  and `ROW_EXITING` use the System default and vanish under Reduce Motion).

## Verified (Runner 1, iOS 27, dev build on Metro, mock store)
- Opening, with the mock's `fetchProducts` delayed 1.5 s (temporary, not committed): Buy's top edge
  is at 2080 px from the end of the slide until Restore is tapped; spinner → "Buy for $2.99"
  cross-fades over ~11 frames.
- Restore with nothing: spinner and message fade in; Buy rises 2080→2067→2048→2000→1998 over 4 frames.
- Buy: title, tagline and footer cross-fade to "Pro is unlocked" / Done over ~6–8 frames; the old
  footer fades out while Done fades in, with no empty frame.
- Reduce Motion (`defaults write com.apple.Accessibility ReduceMotionEnabled`): positions step in
  one frame, and the message, Done and the title still fade.
- Price failure (temporary throw in the mock): the error row fades in above and Buy stays at 2080 px.
- Light and dark screenshots; `.maestro/qa/pro.yaml` passes (XXXL footer intact); tsc and lint clean.

## Pitfalls
- ffmpeg rawvideo output resamples variable-frame-rate `recordVideo` files; pass
  `-fps_mode passthrough` or the frame indices stop matching the `pts_time` list.

## Not verified
- Android (Mac job). There is no platform branch; the fades are plain Reanimated layout animations.
