# #347: Move a bill sheet clears the Duo status column in RTL (2026-12-08)

## What changed
- `app/move-bill.tsx`: the sheet container takes its side padding from `useGutters()` (safe-area left/right,
  swapped for RTL, plus the 16 pt gutter) instead of a fixed `padding`. On the folded Duo the 84 pt status column
  sits on the trailing edge, which is the right in ar/he/ur, where the title is right-aligned.
- Standard iPhones have 0 side insets, so `useGutters()` gives the same 16 pt as before.

## Verified
- `Duo Runner 1 #347` (iOS 27.1, duoctl v0.2.1, Runner 1's dev build, store-demo Metro on 8137),
  `bun store:screenshots:duo ar-SA` and `he`: folded `move.png` read, title and subtitle fully clear of the
  clock/Wi-Fi column.
- `bunx tsc --noEmit`, `bun run lint`.

## Not verified / follow-ups
- Standard iPhone before/after not screenshotted: by construction unchanged (insets 0).
- `ur` capture failed twice at "Nothing on screen is labelled /^[^,]+, [^,]+, Mesa Health, /" (an earlier scene,
  not the move sheet), so ur 04-move is not recaptured. Raw non-en sets are gitignored, so none of the recaptures
  are committed; recapture and upload belong with the next editable App Store version (see the #337 note).
