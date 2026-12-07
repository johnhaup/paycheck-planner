# #313: Paychecks gear and Mark all paid no longer scroll the list to the top (iOS 27)

## What changed and why
- Cause (same as HAU-868's Sort): iOS 27 turns a tap anywhere on the navigation bar into scroll
  to top, and a React view in `headerRight` does not stop that recogniser. A native
  UIBarButtonItem does.
- `app/(tabs)/(paychecks)/_layout.tsx`: on iOS the gear is a native item through
  `unstable_headerRightItems` (SF Symbol `gearshape`, label = "Settings" so the a11y label and
  Maestro's `tapOn: "Settings"` still match, tint `textDefault`). Android keeps the Pressable.
- `src/components/payDateDetail/MarkAllPaidButton.tsx`: `markAllPaidHeaderRight` is replaced by
  `markAllPaidHeaderOptions(payDate, sourceId, show, color)`, which returns
  `unstable_headerRightItems` on iOS (label in Manrope 600, `primaryText`) and the old
  `headerRight` on Android. The native item reads the unpaid bills from the store at press time.
  The press logic (`markAllPaid`) is shared with the embedded summary button.
- `PayDateDetail`'s `setOptions` effect also re-applies on a theme change, because a native
  item's colour is fixed when it is set (a React view used to follow `useColors`).

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, dev build)
- Dark: Paychecks scrolled to Jan 15/22/29, tapped the gear while recording: the gear dims on
  press, the rows stay put behind the rising sheet, and after Close the list is on the same cards.
- Status-bar tap (clock) still scrolls Paychecks to the top with the large title and chart out.
- Pay date (Brightline) scrolled to "Add one-time expense", tapped Mark all paid while recording:
  bills check off, "Marked all paid" toast with Undo, the button disappears, and "Add one-time expense"
  stays at the same y in every frame. The rating sheet asks afterwards, as before. Unpaying one bill brings the button back.
- Light: the same gear and Mark all paid checks pass; the gear is dark, Mark all paid is green ink.
- Thai and Telugu (longest translations) fit in the bar.
- tsc and lint are clean.

## Follow-ups / pitfalls
- In Thai the native item takes more of the bar than the old 40% capped button did, and the
  "Pay date" title truncates ("วันจ่าย..."). `width` on a titled native item does nothing (tried).
- Not checked: Android (code path unchanged, same Pressable as before).
- Close buttons in modal sheets (`app/_layout.tsx`) are still React `headerRight` views; a jump to
  top there goes away with the sheet, so they were left alone.
