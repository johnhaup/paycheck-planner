import { beforeEach, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

// The section signed in with Drive sync on; the rows only record what they were given
const signOut = mock(async (_options: { deleteCloudCopy: boolean }) => {});
const setEnabled = mock(async (_enabled: boolean) => {});
const links = new Map<string, () => void>();
let toggleValue: boolean | undefined;
let choose: "destructive" | "cancel" = "cancel";
const askSheet = mock(async (_title: string, _message: string, choices: { label: string; role: string; value: boolean }[], _options?: unknown) => {
  return choices.find((choice) => choice.role === choose)?.value;
});

mock.module("react-native", () => ({
  Platform: { OS: "android" },
  AppState: { addEventListener: () => ({ remove() {} }) },
  Keyboard: { dismiss: () => {} },
  AccessibilityInfo: { sendAccessibilityEvent: () => {} },
}));
globalThis.requestAnimationFrame = () => 0;
mock.module("@johnhaup/expo-cloud-sync", () => ({
  useCloudSync: () => ({ state: "idle", lastSyncedAt: null, setEnabled, signOut }),
}));
mock.module("@johnhaup/app-kit/ask", () => ({ ask: askSheet }));
mock.module("@/hooks/useLocale", () => ({ useT: () => (key: string) => key }));
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => "en-US" }));
mock.module("@/utils/haptics", () => ({ hapticSuccess: () => {} }));
mock.module("@/utils/toastError", () => ({ toastError: () => {} }));
mock.module("@/components/settings/SettingsLinkRow", () => ({
  SettingsLinkRow: ({ label, onPress }: { label: string; onPress: () => void }) => {
    links.set(label, onPress);
    return null;
  },
}));
mock.module("@/components/settings/SettingsToggleRow", () => ({
  SettingsToggleRow: ({ value }: { value: boolean }) => {
    toggleValue = value;
    return null;
  },
}));

const { SettingsSyncSection } = await import("@/components/settings/SettingsSyncSection");

async function pressDeleteCopy() {
  renderToStaticMarkup(<SettingsSyncSection />);
  links.get("settings.sync.android.deleteCopy")?.();
  await Bun.sleep(0);
}

beforeEach(() => {
  signOut.mockClear();
  setEnabled.mockClear();
  askSheet.mockClear();
  links.clear();
});

test("deleting the Drive copy asks with a destructive Delete and a Cancel", async () => {
  choose = "cancel";
  await pressDeleteCopy();

  expect(askSheet).toHaveBeenCalledTimes(1);
  expect(askSheet.mock.calls[0][2]).toEqual([
    { label: "common.delete", value: true, role: "destructive" },
    { label: "common.cancel", value: false, role: "cancel" },
  ]);
  // The row's ref, so the screen reader goes back to Delete once the sheet has left
  expect(askSheet.mock.calls[0][3]).toEqual({ returnFocus: { current: null } });
});

test("Cancel deletes nothing and leaves sync on", async () => {
  choose = "cancel";
  await pressDeleteCopy();
  renderToStaticMarkup(<SettingsSyncSection />);

  expect(signOut).not.toHaveBeenCalled();
  expect(setEnabled).not.toHaveBeenCalled();
  expect(toggleValue).toBe(true);
});

test("Delete signs out and deletes the Drive copy", async () => {
  choose = "destructive";
  await pressDeleteCopy();

  expect(signOut).toHaveBeenCalledWith({ deleteCloudCopy: true });
});
