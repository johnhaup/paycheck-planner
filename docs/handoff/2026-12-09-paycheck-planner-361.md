# paycheck-planner-361: Android Back closes an open search on Expenses

## What changed and why
- `app/(tabs)/expenses/index.tsx`: the search bar gets a `ref` (`SearchBarCommands`) and Android's
  `onOpen` / `onClose`, kept in `searchOpen`. While search is open and Expenses is focused
  (`useFocusEffect`), a `BackHandler` listener calls `cancelSearch()`, clears the query and returns
  `true`, so Back closes search (header and full list back) and stays on the tab. It is removed when
  search closes or the screen loses focus, so Back with search closed leaves the tab as before.
- `onClose` (also fired by the X once the field is empty) clears `query`, so a closed search never
  leaves a filtered list behind. If the last bill is deleted while searching (the bar unmounts with
  no `onClose`), render resets `searchOpen` and `query`.
- Why: react-native-screens' `CustomSearchView` adds its own `OnBackPressedCallback` when search
  opens, but under the native tabs it never caught Back; React Native's JS `BackHandler` does run.
- iOS: no Back button; the listener returns early off Android. `onOpen` / `onClose` are Android-only props.

## Verified (AVD `runner`, API 35, 1080x2400, dark, sample data, Debug build on Metro)
- Before (this branch without the change): Ele → Back (keyboard down) → Back went to Paychecks;
  Expenses still showed "Ele" and only Electric afterwards (the issue's bug).
- After: Ele → Back closes the keyboard, search stays → Back shows the "Expenses" title, Sort and the
  magnifier, all 8 bills, still on Expenses. A third Back goes to Paychecks; tapping Expenses again
  shows the full list with search closed. Reopening search shows an empty "Search bills".
- X: the first tap clears the text (field stays open), the second closes search. This is the stock
  Android SearchView, and the change does not touch it.
- Search open → Income tab → Back goes to Paychecks (handler off when Expenses is not focused);
  back on Expenses search is still open with "Ele" (tab switch, not Back), and Back closes it.
- `bunx tsc --noEmit`, `bun run lint` clean.

## Not verified
- iOS (Linux machine). No iOS code path changed (the listener is Android only; `onClose` is not
  called on iOS), so the X / Cancel there works as before.

## Pitfalls
- `CI=1 bunx expo start` disables file watching: edits made after Metro starts never reach the app.
- The dev menu's floating button sits on top of the Expenses magnifier. Launch with
  `exp+paycheck-planner://?__expo_url=...&__expo_disable_fab=1` before tapping the header.
- `bunx prettier --write` reformats the whole file (it has no repo config); don't run it.
