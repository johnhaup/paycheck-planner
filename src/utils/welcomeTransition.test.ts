import { expect, test } from "bun:test";
import { welcomeOverlayTop, welcomeTransition } from "@/utils/welcomeTransition";

test("waits for the Welcome copy and accepts a measured top of zero", () => {
  expect(welcomeTransition(true, null)).toBe("measure");
  expect(welcomeTransition(true, 0)).toBe("fade");
  expect(welcomeTransition(true, -20)).toBe("fade");
});

test("leaves the fade alone before income arrives and while the list mounts", () => {
  expect(welcomeTransition(false, null)).toBe("idle");
  expect(welcomeTransition(false, 150)).toBe("idle");
});

test("positions Welcome relative to the list origin, including while scrolled", () => {
  expect(welcomeOverlayTop(104, 80)).toBe(24);
  expect(welcomeOverlayTop(104, 0)).toBe(104);
  expect(welcomeOverlayTop(80, 80)).toBe(0);
  expect(welcomeOverlayTop(60, 80)).toBe(-20);
});
