# Google Drive delete confirmation · #457

The runner has zero Google accounts, so the signed-in state was stubbed. No app code changed.

- Test: `SettingsSyncSection.test.tsx` checks the sheet's choices (destructive Delete, cancel Cancel),
  that Cancel calls neither `signOut` nor `setEnabled` and leaves the switch on, and that Delete
  calls `signOut({ deleteCloudCopy: true })`.
- Emulator (API 35): uncommitted stub in `SettingsSyncSection` (state `idle`, `signOut` replaced by
  a logging no-op), bundled with `runner devapp` (Release, not debug), then reverted.
  Sample data loaded. Light and Dark: red Delete, quiet Cancel ([light](457/confirm-light.png),
  [dark](457/confirm-dark.png)). Cancel closed the sheet, sync stayed on, sample data stayed, and
  logcat had `[457] stub active` but never `[457] delete no-op`.
- The Android row reads "Sign out and delete Google Drive copy"; "Turn off and delete" is iOS copy.

Unverified: the flow with a real Google account and a real Drive copy (blocked: zero accounts).

Pitfalls:
- No component renderer here: the test uses `react-dom/server` with the row components mocked
  (`react-dom` added as a dev dependency).
- bun's `mock.module` is shared across test files: every `react-native` mock needs every named
  export any test imports (`pro.test.ts` gained `Keyboard`).
