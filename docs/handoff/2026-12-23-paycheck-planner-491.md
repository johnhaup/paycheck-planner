# VoiceOver focus jumps to a toast and is stranded when it leaves, iOS (#491)

## Cause
sonner-native draws iOS toasts in react-native-screens' `FullWindowOverlay`, mounted while a toast is up.
That overlay (`RNSFullWindowOverlay.mm`) marks its container `accessibilityViewIsModal = YES` and posts
`UIAccessibilityLayoutChangedNotification` aimed at it on every mount, and says nothing when it is removed:
VoiceOver moves into the toast, cannot see the screen under it, and keeps an empty outline afterwards.
Not specific to Settings: the same over the tabs (control run on the old code) ![](491/vo-tabs-before.jpg).

## What changed
- `patches/react-native-screens@4.30.1.patch`: the overlay takes the cursor only when it is modal, and a
  modal one posts layout-changed (nil) when removed, so VoiceOver re-homes instead of keeping a dead outline.
- `src/components/ToastOverlay.tsx` (the Toaster's `ToasterOverlayWrapper`, iOS) + `src/utils/toast.ts`.
  Every toast goes through `@/utils/toast`, never `sonner-native` directly.
  - Message-only toast: overlay not modal, cursor stays put, message spoken (`announceForAccessibility`,
    queued, repeated up to twice when VoiceOver reports it dropped).
  - Toast with an action (Undo): overlay modal, cursor goes to the toast so Undo is a flick away. With
    `returnFocus` (`withUndo`'s 4th argument; Erase all data and Restore from backup pass their row) the
    overlay turns non-modal as the toast starts leaving and the row gets the cursor. Without one VoiceOver
    picks (over a pay date: the Back button).
- `.maestro/qa/` (not smoke): wait for "Sample data loaded" to leave before tapping the gear under it. The
  always-modal overlay used to hide the screen from Maestro while any toast was up.

## Verified (Runner 1, iOS 27, dev build with the patch, real VoiceOver, bursts of screenshots)
- Restore purchases (`-proStoreMock`, Pro bought): cursor stays on the row during and after "Pro restored"
  ![](491/vo-restore.jpg); `announcementFinished` reported success (probe, removed).
- Erase all data → Delete: cursor on the toast, then on the Erase all data row ![](491/vo-erase-delete.jpg).
- Tabs: sample-data toast leaves the cursor alone ![](491/vo-tabs-after.jpg); Mark all paid's Undo toast takes
  it and it lands on Back when the toast goes ![](491/vo-tabs-undo.jpg). Light mode ![](491/light-toast.jpg).
- typecheck, lint, tests (new `toast.test.ts`); Maestro suite on the dev build: 6/6 (pro and expenses only after un-minimizing the pool simulator's keyboard, brain `qa.md`). Not verified: spoken output by ear, a physical iPhone, Restore from backup with VoiceOver, Android.

## Pitfalls
- A non-modal overlay over a native modal (Settings) is invisible to Maestro and to VoiceOver's swipe order:
  an action toast must stay modal or Undo cannot be reached there. Message toasts over Settings cannot be
  asserted in a flow on iOS.
- A focus event sent in the commit that removes a modal overlay is dropped (VoiceOver re-homes ~1 s later
  to the row under the last touch). Make the overlay non-modal first, then send it.
- Try with sample data leaves VoiceOver's outline where the button was until the next gesture: #494.
- VoiceOver on the simulator: shoot a burst (every 0.3 s); the dev build's review prompt takes the cursor 4.5 s after Mark all paid.
