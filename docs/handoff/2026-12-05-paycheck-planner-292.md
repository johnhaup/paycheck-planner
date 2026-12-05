# paycheck-planner-292: one-time form's Cancel and Add under the tab bar after the keyboard closes

## What changed
- `PayDateDetail`'s `KeyboardAwareScrollView` gets `mode="layout"` and `disableScrollOnKeyboardHide`.

## Why
- On keyboard hide the default `insets` mode either scrolls back to the offset from before the keyboard
  (the form had just opened, its end below the bar) or removes its "ghost padding" by scrolling to
  `contentSize - height`. Both ignore the tab bar inset: React Native's iOS scroll limits
  (`scrollToEnd`, the clamp in `scrollToOffset`) use `contentInset`, not UIKit's
  `adjustedContentInset`, which holds the bar added by `contentInsetAdjustmentBehavior="automatic"`
  (#251). A drag fixed it because UIKit bounces back to the right limit.
- `layout` mode grows a spacer view instead of an inset, and `disableScrollOnKeyboardHide` stops
  the scroll back, so the list stays where the keyboard put it (the form's end above the keyboard),
  which is well above the bar once the keyboard is gone.
- Tried: `layout` alone. The list still scrolls back to the pre-keyboard offset (buttons under the bar).
  HAU-891 used `layout` on the expense form for a similar jump at keyboard close.

## Verified (Runner 1, iPhone 17 Pro, iOS 27.0, Debug on Metro, sample data, Dark and Light)
- Scratch flow, Brightline Co. pay date > Add one-time expense, keys tapped one by one: keyboard up,
  form ends above it; tap on the "ONE-TIME EXPENSE" header closes it: Cancel and Add fully above
  the bar with a clear gap. Before the change the same steps left the row cut by the bar.
- After the close, Cancel closes the form and stays on the pay date; Add (payee T, 42) adds "T $42.00"
  under This paycheck and stays on the pay date. Number pad up: Add by label adds the expense.
- `bunx tsc --noEmit`, `bun run lint` clean. `.maestro/qa/`: 5/6 pass; `expenses` fails at its XXXL
  text-size relaunch (`".* paychecks"` is below the fold on Paychecks). It fails the same with
  `main`'s code; filed as its own ticket (Expenses flow text-size relaunch).

## Not verified
- Android (the keyboard props are the same on Android; layout mode is what HAU-891 uses there too).
- The embedded pay date beside the Paychecks list on a regular-width screen (same component).

## Pitfall
- Maestro `inputText` types as a hardware keyboard: the software keyboard is mid-animation in a
  screenshot right after it. Tap keys (`tapOn: "C"`, `"next"`, digits) to judge keyboard layout.
