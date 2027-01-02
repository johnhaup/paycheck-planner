const STUBS = {
  Platform: { OS: "android" as "android" | "ios" },
  AppState: { addEventListener: () => ({ remove() {} }) },
  Share: {},
  Linking: {},
  Keyboard: { dismiss: () => {} },
  AccessibilityInfo: {},
};

/**
 * The `react-native` every test file hands to `mock.module`. bun links a mocked module's export names once
 * per `bun test` run: a later file whose mock adds a name fails with "Export named … not found", but only
 * when it runs after a file whose mock lacks it, and the file order differs between macOS and Linux
 * (paycheck-planner#498). So every mock has the same names: add a new one here, not in one test.
 */
export function reactNativeMock(overrides: Partial<Record<keyof typeof STUBS, object>> = {}) {
  return { ...STUBS, ...overrides };
}
