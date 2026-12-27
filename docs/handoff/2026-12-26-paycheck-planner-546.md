# Income form inline props

Stable ref and text-change callbacks keep each input wired to its validation
field. Both AppColumns content props are memoized.

- Typecheck, lint and all 288 unit tests passed.
- Runner 1, iOS 27.0, Debug on Metro. The targeted Maestro weekly flow added
  and renamed a source. Typing without tapping another field cleared the
  required-name and invalid-amount errors after refused saves.
- Dark captures show the [blank form](546/empty-dark.png), the
  [focused name error](546/name-error-dark.png), and the
  [weekly form](546/weekly-dark.png) with its first pay date.
- Light captures show the [blank form](546/empty-light.png), the
  [focused second-day error](546/day-error-light.png) after a duplicate day,
  the [cleared error](546/edited-light.png) after typing, and the
  [saved semi-monthly source](546/saved-light.png) with days 1 and 10.
  Maestro added the semi-monthly source. AXe tapped the on-screen number
  pad to finish the edit after Maestro's erase left the original value.
- Simulator released. The full Maestro suite was outside this targeted run.
