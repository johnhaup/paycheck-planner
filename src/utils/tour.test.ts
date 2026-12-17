import { expect, test } from "bun:test";
import { initialTourSeen } from "@/utils/tour";

test("a fresh install gets both tours", () => {
  expect(initialTourSeen(false, false)).toEqual({ paychecksSeen: false, settingsSeen: false });
});

test("an update over a budget with income gets neither on its own", () => {
  expect(initialTourSeen(true, false)).toEqual({ paychecksSeen: true, settingsSeen: true });
});

test("a launch that skips the tours marks both seen", () => {
  expect(initialTourSeen(false, true)).toEqual({ paychecksSeen: true, settingsSeen: true });
});
