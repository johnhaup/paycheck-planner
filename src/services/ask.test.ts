import { beforeEach, expect, mock, test } from "bun:test";

const platform = { OS: "android" as "android" | "ios" };
const sendAccessibilityEvent = mock((_target: unknown, _event: string) => {});
const askSheet = mock(async (..._args: unknown[]) => "answer");
let frames: FrameRequestCallback[] = [];

mock.module("react-native", () => ({
  Platform: platform,
  AppState: { addEventListener: () => ({ remove() {} }) },
  Keyboard: { dismiss: () => {} },
  AccessibilityInfo: { sendAccessibilityEvent },
}));
mock.module("@johnhaup/app-kit/ask", () => ({ ask: askSheet }));
mock.module("@/localization/i18n", () => ({ t: (key: string) => key, formatOrdinal: String }));
globalThis.requestAnimationFrame = (frame: FrameRequestCallback) => frames.push(frame);

const { ask } = await import("@/services/ask");

const CHOICES = [{ label: "OK", value: "answer" }];

beforeEach(() => {
  platform.OS = "android";
  sendAccessibilityEvent.mockClear();
  frames = [];
});

function runFrames() {
  frames.forEach((frame) => frame(0));
}

test("Android: focus goes back to the control that asked one frame after the answer", async () => {
  const control = { current: { id: "row" } };
  expect(await ask("Title", undefined, CHOICES, { returnFocus: control as never })).toBe("answer");
  expect(sendAccessibilityEvent).not.toHaveBeenCalled();
  runFrames();
  expect(sendAccessibilityEvent).toHaveBeenCalledWith(control.current, "focus");
});

test("Android: a control that unmounted with the answer is left alone", async () => {
  const control = { current: { id: "row" } as { id: string } | null };
  await ask("Title", undefined, CHOICES, { returnFocus: control as never });
  control.current = null;
  runFrames();
  expect(sendAccessibilityEvent).not.toHaveBeenCalled();
});

test("iOS and questions with no control leave focus to App Kit", async () => {
  await ask("Title", undefined, CHOICES);
  platform.OS = "ios";
  await ask("Title", undefined, CHOICES, { returnFocus: { current: { id: "row" } } as never });
  expect(frames).toHaveLength(0);
});
