import { expect, test } from "bun:test";
import { keyboardSheetGap } from "@/utils/keyboardSheet";

test("unfolding with the Android keyboard open reserves the taskbar and button gap", () => {
  expect(keyboardSheetGap(true, 443, 24)).toBe(0);
  expect(keyboardSheetGap(true, 852, 32)).toBe(48);
});

test("closed keyboards and iOS keep the regular sheet gap", () => {
  expect(keyboardSheetGap(false, 443, 24)).toBe(16);
  expect(keyboardSheetGap(false, 852, 32)).toBe(16);
});
