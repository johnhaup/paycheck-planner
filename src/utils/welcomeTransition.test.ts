import { expect, test } from "bun:test";
import { welcomeTransition } from "@/utils/welcomeTransition";

test("waits for the Welcome copy and accepts a measured top of zero", () => {
  expect(welcomeTransition(true, null)).toBe("measure");
  expect(welcomeTransition(true, 0)).toBe("fade");
  expect(welcomeTransition(true, -20)).toBe("fade");
});

test("leaves the fade alone before income arrives and while the list mounts", () => {
  expect(welcomeTransition(false, null)).toBe("idle");
  expect(welcomeTransition(false, 150)).toBe("idle");
});
