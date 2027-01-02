import { expect, mock, test } from "bun:test";
import { reactNativeMock } from "@/testing/reactNativeMock";
import { storeSettings } from "@/db/settings";

let presented: (() => void) | undefined;
let appState: ((state: string) => void) | undefined;
let external = Promise.withResolvers<void>();
let browser = Promise.withResolvers<{ type: string }>();
const platform = { OS: "ios" };

mock.module("react-native", () => reactNativeMock({
  Platform: platform,
  Linking: { openURL: () => external.promise },
  AppState: {
    addEventListener(_event: string, fn: typeof appState) {
      appState = fn;
      return { remove() { appState = undefined; } };
    },
  },
}));
mock.module("expo", () => ({
  requireOptionalNativeModule: () => null,
  requireNativeModule: () => ({
    addListener(_event: string, fn: typeof presented) {
      presented = fn;
      return { remove() { presented = undefined; } };
    },
  }),
}));
mock.module("@/utils/themeTransition", () => ({ crossFadeTheme: mock() }));
mock.module("expo-application", () => ({}));
mock.module("expo-store-review", () => ({}));
mock.module("expo-web-browser", () => ({
  WebBrowserPresentationStyle: { PAGE_SHEET: "pageSheet" },
  openBrowserAsync: () => browser.promise,
}));
mock.module("@johnhaup/app-kit/ask", () => ({ ask: mock() }));
mock.module("@/localization/i18n", () => ({ t: String, formatOrdinal: String }));

const { openPaymentLink } = await import("@/utils/links");
const { useThemeStore } = await import("@/stores/themeStore");

test("Ask defaults on for new and existing budgets and restores explicit false", () => {
  const defaults = useThemeStore.getInitialState();
  expect(defaults.askToMarkPaidAfterLink).toBe(true);
  const hydrate = (settings: Record<string, unknown>) => ({ ...defaults, ...storeSettings(settings, "theme") });
  expect(hydrate({ autoMarkPaidOnLinkTap: false }).askToMarkPaidAfterLink).toBe(true);
  expect(hydrate({ askToMarkPaidAfterLink: false }).askToMarkPaidAfterLink).toBe(false);
});

test("only the first link gets presentation, before dismissal, and failed launches do not ask", async () => {
  const ask = mock();
  const duplicate = mock();
  platform.OS = "ios";
  openPaymentLink("example.com", ask);
  openPaymentLink("example.com", duplicate);
  expect(ask).not.toHaveBeenCalled();
  presented?.();
  expect(ask).toHaveBeenCalledTimes(1);
  expect(duplicate).not.toHaveBeenCalled();
  browser.resolve({ type: "cancel" });
  await Bun.sleep(0);
  expect(presented).toBeUndefined();
  for (const result of ["locked", "error", "cancel"]) {
    browser = Promise.withResolvers();
    openPaymentLink("example.com", ask);
    if (result === "error") browser.reject(new Error());
    else browser.resolve({ type: result });
    await Bun.sleep(0);
    expect(presented).toBeUndefined();
  }
  expect(ask).toHaveBeenCalledTimes(1);
});

test("Custom Tab asks on successful opening", async () => {
  platform.OS = "android";
  const ask = mock();
  browser = Promise.withResolvers();
  openPaymentLink("example.com", ask);
  browser.resolve({ type: "opened" });
  await Bun.sleep(0);
  expect(ask).toHaveBeenCalledTimes(1);
});

test("external link requires both success and a round trip in either order", async () => {
  for (const first of [true, false]) {
    const ask = mock();
    external = Promise.withResolvers();
    openPaymentLink("maps://example", ask);
    if (first) external.resolve();
    await Promise.resolve();
    appState?.("active");
    appState?.("background");
    expect(ask).not.toHaveBeenCalled();
    appState?.("active");
    if (!first) {
      expect(ask).not.toHaveBeenCalled();
      external.resolve();
    }
    await Promise.resolve();
    expect(ask).toHaveBeenCalledTimes(1);
    expect(appState).toBeUndefined();
  }
  const ask = mock();
  external = Promise.withResolvers();
  openPaymentLink("missing://example", ask);
  external.reject(new Error());
  await Promise.resolve();
  expect(ask).not.toHaveBeenCalled();
  expect(appState).toBeUndefined();
});
