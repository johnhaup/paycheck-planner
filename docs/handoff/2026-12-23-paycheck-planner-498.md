# Android build's `bun run test` fails in `toast.test.ts` (#498)

## Cause
Not an app or flow bug: a test-order problem. Three test files call `mock.module("react-native", …)`.
`pro.test.ts` and `SettingsSyncSection.test.tsx` mocked `Platform`, `AppState`, `Keyboard`; `toast.test.ts`
(#491) added `AccessibilityInfo`. bun links a mocked module's export names once per `bun test` run, so when
`pro.test.ts` runs first (it imports `@/services/pro`, which imports `react-native`), the later mock cannot
add a name and `toast.ts` fails to link: "Export named 'AccessibilityInfo' not found". bun runs files in
directory order: on the Mac `toast.test.ts` came first and passed, on Linux `pro.test.ts` comes first.
Reproduce on any machine: `bun test src/services/pro.test.ts src/utils/toast.test.ts` on b8c3348.

## What changed
- `src/testing/reactNativeMock.ts`: `reactNativeMock(overrides)`, the one shape (same export names) every
  test hands to `mock.module("react-native", …)`.
- The three test files use it. `src/utils/toast.ts` and all app code are untouched.

## Verified (Linux worker, bun 1.4.2)
- `bun run test`: 219 pass, 0 fail, no unhandled error (was 214 pass, 1 fail, 1 error).
- `bun test --randomize` three times and the failing pair in both orders: 0 fail.
- `bun run typecheck`, `bun run lint`: clean.
- Release APK launched on the `runner` emulator (no JS change, sanity only).
- Not verified here: iOS VoiceOver behaviour of #491 (the util is unchanged, its five tests pass).

## Pitfall
- A test that needs another `react-native` export adds a stub for it to `src/testing/reactNativeMock.ts`
  and overrides it in the test. Never write a literal `react-native` mock in one test file.
- Before merging a new `mock.module` of a shared module, run `bun test --randomize` a few times: the Mac's
  file order hides what Linux's shows.
