# #231 Pay date: one-time expense form under the tab bar and the keyboard

## What changed and why
- `OneTimeExpenseForm`: Payee is `autoFocus`ed when the form opens, so the keyboard comes up and the
  list scrolls the card into view with it (the old form opened under the floating tab bar, unfocused).
  Payee has `returnKeyType="next"` and `submitBehavior="submit"`; Return focuses Amount.
- The list's `KeyboardAwareScrollView` scrolls the focused input to `bottomOffset` above the keyboard.
  The form measures (onLayout) the card's height and each field's bottom and reports
  `card height - focused field bottom + keyboardOffset` up to `PayDateDetail`, which passes it as
  `bottomOffset`. So the whole rest of the card (Amount, Cancel / Add) sits above the keyboard with
  either field; with no field focused it falls back to `MEASUREMENTS.keyboardOffset`. The library
  re-syncs when `bottomOffset` changes. Measured, so it follows text size.
- `AppFormSection` passes `onLayout` through. `renderScrollComponent` moved into the component
  (useCallback on the offset); the element type stays the same, so the scroll view does not remount.
- No new strings.

## Verified (Runner 1, iPhone 17 Pro, iOS 27, dev build on Metro 8082)
- Scratch Maestro flow with `simctl io recordVideo` (frames at 10 fps), sample data, list at its end:
  tap "Add one-time expense" → keyboard up, list scrolls over ~0.4 s with the keyboard, header,
  Payee, Amount, Cancel, Add all above it. Typing in Payee: Amount and Add visible. "next" key →
  caret in Amount, number pad, Add visible; tap Add → bill "Tax $42" in This paycheck, form fades,
  list glides back. Cancel → same fade, no jump. Dark default size and Light at XXXL.
- `.maestro/qa/paychecks.yaml` and `pro.yaml` pass. `bunx tsc --noEmit`, `bun run lint` clean.
- Not checked: Android (Mac), Duo embedded pane (same component, no Duo created).

## Pitfalls
- Maestro `inputText` types as a hardware keyboard on the simulator: the software keyboard hides
  and reappears mid-type and a following `tapOn: "Add"` can land on the number pad. To judge
  keyboard layout, tap keys (`tapOn: "T"`, the return key is `tapOn: "next"`, digits `tapOn: "4"`).
