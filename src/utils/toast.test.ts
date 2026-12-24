import { beforeEach, expect, mock, test } from "bun:test";

import { reactNativeMock } from "@/testing/reactNativeMock";

type Finished = (event: { announcement: string; success: boolean }) => void;

const spoken: string[] = [];
const focused: [unknown, string][] = [];
let finished: Finished = () => {};
const shown = mock((_message: string, _options?: object) => 1);

mock.module("react-native", () =>
  reactNativeMock({
    Platform: { OS: "ios" },
    AccessibilityInfo: {
      announceForAccessibilityWithOptions: (message: string) => spoken.push(message),
      addEventListener: (_event: string, handler: Finished) => {
        finished = handler;
      },
      sendAccessibilityEvent: (control: unknown, event: string) => focused.push([control, event]),
    },
  })
);
mock.module("sonner-native", () => ({
  toast: Object.assign(shown, { success: shown, error: shown, dismiss: () => {} }),
}));

const { resetToastOverlay, returnToastFocus, toast, useToastOverlayStore } = await import("@/utils/toast");

beforeEach(() => {
  spoken.length = 0;
  focused.length = 0;
  shown.mockClear();
});

test("a toast is shown and spoken once when VoiceOver finishes it", () => {
  toast.success("Pro restored");
  finished({ announcement: "Pro restored", success: true });
  finished({ announcement: "Pro restored", success: false });
  expect(shown).toHaveBeenCalledTimes(1);
  expect(spoken).toEqual(["Pro restored"]);
});

test("a dropped announcement is said again, twice at most", () => {
  toast("Sample data loaded");
  expect(useToastOverlayStore.getState().modal).toBe(false);
  for (let i = 0; i < 4; i++) finished({ announcement: "Sample data loaded", success: false });
  expect(spoken).toEqual(["Sample data loaded", "Sample data loaded", "Sample data loaded"]);
});

test("a toast with an action takes the cursor instead of being spoken, and hands it back as it leaves", () => {
  const row = { current: { row: true } };
  const action = { label: "Undo", onClick: () => {} };
  // @ts-expect-error a stand-in for the row's host instance
  toast("All data erased", { action }, row);
  const options = shown.mock.calls[0][1] as { action: object; onAutoClose: () => void };
  expect(options.action).toBe(action);
  expect(spoken).toEqual([]);
  expect(useToastOverlayStore.getState().modal).toBe(true);

  options.onAutoClose();
  expect(useToastOverlayStore.getState().modal).toBe(false);
  returnToastFocus();
  returnToastFocus();
  expect(focused).toEqual([[row.current, "focus"]]);
});

test("an action toast with no control to go back to stays modal until the overlay has left", () => {
  toast("Marked all paid", { action: { label: "Undo", onClick: () => {} } });
  (shown.mock.calls[0][1] as { onDismiss: () => void }).onDismiss();
  expect(useToastOverlayStore.getState().modal).toBe(true);
  resetToastOverlay();
  expect(useToastOverlayStore.getState().modal).toBe(false);
  expect(focused).toEqual([]);
});

test("someone else's dropped announcement is not repeated", () => {
  toast.error("Couldn't reach the store");
  finished({ announcement: "Something else", success: false });
  expect(spoken).toEqual(["Couldn't reach the store"]);
});
