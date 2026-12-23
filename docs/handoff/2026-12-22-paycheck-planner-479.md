# Return VoiceOver focus to the control that asked (#479)

## What changed
- `src/services/ask.ts`: `tell` and `confirmDestructive` take `AskOptions` and forward them to `ask`.
- `SettingsLinkRow`, `SettingsToggleRow` and `AppToggle` accept a `ref` (React 19 prop) for their
  Pressable; the link row in both layouts. Typed `Ref<HostInstance>`: in RN 0.88 `View` is a
  function type, so `useRef<View>` does not match App Kit's `RefObject<HostInstance | null>`.
- `app/settings/index.tsx`: Erase all data, Restore from backup and both reminder switches
  (permission-denied message) pass `{ returnFocus: ref }`.
- `SettingsSyncSection`: merge and delete-copy pass their row's ref. Test asserts the option.
- Expenses Sort: the Android header `Pressable` has a ref and passes it. On iOS Sort is a native
  bar button item (HAU-868) with no React ref, so the ref is null there and nothing changes.

## Verified (Runner 1, iOS 27, dev build on Metro, real VoiceOver via `axe settings set --voiceover on`)
Cursor back on the control after the sheet left:
- Erase all data → Cancel ![](479/vo-erase.jpg); Restore from backup → Cancel ![](479/vo-restore.jpg)
- Payday reminder and Unpaid bill reminder, notifications denied → OK: cursor on the switch
  ![](479/vo-payday.jpg) ![](479/vo-unpaid.jpg) (Pro bought on the mock store first).
- Merge → Not now, delete copy → Cancel ![](479/vo-merge.jpg) ![](479/vo-delete.jpg). The pool
  simulator has no iCloud account, so both rows were forced visible by a local probe (reverted).
- Answered while its screen closes: probe called `router.back()` as Erase's Cancel resolved.
  Settings closed onto Paychecks, no error, no red box ![](479/vo-close.jpg).
- Typecheck, lint, 214 tests pass.

## Not fixed: Sort on iOS
The system does **not** restore focus to the native Sort button: after Cancel no cursor is on
screen ![](479/vo-sort.jpg) and the next swipe lands in the tab bar. Sort stays an Ask sheet on
both platforms (decision 2026-12-19, #431), and react-native-screens gives no handle to a bar
button item, so there is nothing to pass. Filed as #481.

## Left for another machine
- TalkBack on Android: every question above, plus Sort (which has a ref there). Filed as #482.

## Pitfalls
- Metro on the pool did not see file edits made after it started (watchman has no roots): a probe
  only reached the app after killing `expo start` for this worktree and running `runner devapp`.
  After the second restart `Runner 1` was found shut down; `simctl boot` + `runner devapp` fixed it.
- With VoiceOver on, `axe tap --count 2` right after the focusing tap is often swallowed: repeat it.
