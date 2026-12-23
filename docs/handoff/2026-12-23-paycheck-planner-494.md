# VoiceOver cursor follows Welcome to the budget, iOS (#494)

## Cause
A Welcome button that brings the first income ("Try with sample data", the form's "Add income source")
unmounts with Welcome, and nothing tells the screen reader: VoiceOver kept an outline at the old frame.

## What changed
- `app/(tabs)/(paychecks)/index.tsx`: when the Welcome → budget cross-fade ends (`endSwap`, the list at full
  opacity) the screen sends an accessibility `focus` event to the month's left-over amount. It is held
  while another screen is on top (the income form) and sent when Paychecks is the top route again; it is
  dropped when the income came from another tab, so a tab tap keeps its own cursor.
- `AppHeroAmount` / `AppHeroBalance` take an optional `amountRef` (on the counting row or the resting
  text, whichever is mounted); `PaychecksHeader` passes `heroRef` through. `AppText` accepts `ref`.
- No strings, no native change.

## Verified (Runner 1, iOS 27, dev build on Metro, real VoiceOver via axe, screenshot bursts)
- Try with sample data, dark ![](494/vo-sample-dark.jpg) and light ![](494/vo-sample-light.jpg): cursor on
  "$3,317.16"; a flick right goes to "$6,280.00 in · $2,962.84 assigned"; the toast never has the cursor.
- Add income source saved from Welcome (`-skipTips`): cursor on "$3,000.00" as the form closes, flicks go to
  the meta line, then the Dec column ![](494/vo-form.jpg).
- Same without `-skipTips` (first run): the Paychecks tour opens at once and takes the cursor to its card,
  as it does on main ![](494/vo-form-tour.jpg). After sample data the tour comes when the toast has gone.
- typecheck, lint, 219 tests; `smoke.yaml` and `income.yaml` pass on the dev build (VoiceOver off).
- TalkBack: not run (no Android device on this Mac); queued with `runner result` for the Linux machine.
  Not verified either: a physical iPhone, speech by ear.

## Pitfalls
- VoiceOver follows the event about 1 s after it is sent (measured with a probe toast: sent 1.9 s after the
  tap, cursor moved near 3 s; with the toast's announcement nearer 1.4 s). Until then the old outline shows
  and a flick starts from it. Sending earlier does not help: the header is at opacity 0 until the fade and
  VoiceOver ignores the event.
- Tried and dropped: `focusBarButton(title)` at tap time. The cursor sits on "Paychecks" through the swap
  with no dead outline, but a flick right from the title then goes to the Paychecks tab: VoiceOver's
  order after the title is still Welcome's until something posts a layout change.
- `-skipTips` in a scratch flow's `launchApp` keeps the tour from taking the cursor during such checks.
