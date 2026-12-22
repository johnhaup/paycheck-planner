import { expect, test } from "bun:test";
import { paycheckTourPosition } from "@/utils/paycheckTour";

test("waits for the list and expanded title measurements", () => {
  expect(paycheckTourPosition(null, -150, false, 0.5)).toBeNull();
  expect(paycheckTourPosition(0, null, false, 0.5)).toBeNull();
});

test("starts without a glide at either resting offset", () => {
  expect(paycheckTourPosition(0, 0, false, 0.5)).toBe("ready");
  expect(paycheckTourPosition(-149.67, -150, false, 0.5)).toBe("ready");
});

test("replay needs both a finished glide and the top offset", () => {
  expect(paycheckTourPosition(500, -150, false, 0.5)).toBe("away");
  expect(paycheckTourPosition(-150, -150, true, 0.5)).toBe("moving");
  expect(paycheckTourPosition(-149, -150, false, 0.5)).toBe("away");
  expect(paycheckTourPosition(-150, -150, false, 0.5)).toBe("ready");
});
