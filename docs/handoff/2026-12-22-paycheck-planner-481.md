# Expenses Sort returns VoiceOver focus on iOS (#481)

## What changed
- New local Expo module `modules/bar-button-focus/` (iOS only, same shape as `layout-direction`):
  `BarButtonFocus.focus(label)`. With VoiceOver running it walks the key window's visible
  `UINavigationBar`s, finds the first accessibility element with that label (the view, its
  `accessibilityElements`, its subviews; a `UIBarButtonItem` of the top item as a fallback) and
  posts `UIAccessibility.post(.layoutChanged, argument:)`. Public API only, no private class names.
- `src/utils/barButtonFocus.ts`: `focusBarButton(label)`, a no-op when the module is absent (Android).
- `app/(tabs)/expenses/index.tsx`: after the Sort Ask sheet resolves (answered or cancelled) iOS
  sets `sortFocus` to a new `{ label }`; an effect calls `focusBarButton`. An effect because it runs
  after the commit in which the Ask provider un-hides the screen from VoiceOver, as App Kit's own
  `returnFocus` does. The label rides in the state so a language change does not re-fire it.
- Sort is still a native `unstable_headerRightItems` item and still opens the Ask sheet. App Kit,
  react-native-screens and its patch are untouched. No new strings.

## Verified (Runner 1, iOS 27, dev build rebuilt by `runner devapp`, real VoiceOver via axe)
- The plan's first variant worked as written (`.layoutChanged`, the found view); none of the
  fallbacks (bar button item first, extra main-queue hop, `.screenChanged`) was needed.
- Sort → Name: list re-sorted, cursor on Sort ![](481/vo-sort-answer.jpg)
- Sort → Cancel: cursor on Sort, dark ![](481/vo-sort-cancel.jpg) and light
  ![](481/vo-sort-cancel-light.jpg); one swipe right then lands on the "Expenses" title, not the tab bar.
- Control: with the `focusBarButton` call stubbed out, Sort → Cancel left no cursor on screen
  (the #479 state), so the module is what returns it.
- HAU-868, VoiceOver off, light and dark: Sort → Cancel and Sort → Name leave the filter control
  where it was and "Search bills" hidden.
- typecheck, lint, 214 tests pass; `.maestro/qa/expenses.yaml` passes on the dev build.

## Not verified
- A physical iPhone, and locales other than English (the match is on the localized
  `expenses.sort.title`, the same string the bar item is given, so it should hold).
- Android is unchanged (module is Apple-only); TalkBack is #482.

## Pitfalls
- A new native module: builds from before this commit lack it and silently do nothing.
- Once, after a fresh launch with VoiceOver on, "Search bills" was already showing when the
  Expenses tab was activated, before Sort was touched (cause not looked into; not from Sort).
- A VoiceOver double tap acts on the focused element, wherever the tap lands: focus first.
