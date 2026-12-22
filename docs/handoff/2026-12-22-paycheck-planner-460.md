# Welcome alignment · #460

Measure Welcome and its full-height sibling list in the same UI worklet.
Subtract the list origin so Android's toolbar height is counted once.
Keep the list first for iOS large titles. Missing measurements still release income.

API 35 Release, all three scales at 1, clean data for each path.
Rows show sample Dark and Light, then Payroll $1,500 weekly Dark and Light.
Welcome stayed put through dimming and overlap. No double buttons or blank frame.
Typecheck, lint and 207 tests passed including zero, negative and shifted origins.
iOS simulator verification is tracked in #462.

![Welcome before, during and after each transition](460/frames.jpg)
