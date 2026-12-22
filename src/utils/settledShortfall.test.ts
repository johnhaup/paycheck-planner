import { expect, test } from "bun:test";
import { settledShortfall } from "@/utils/settledShortfall";

test("Rent only shows a shortfall at the settled negative balance", () => {
  expect(settledShortfall(-767, 883, true)).toBeNull();
  expect(settledShortfall(-767, -767, false)).toBe(767);
  expect(settledShortfall(883, -767, true)).toBeNull();
  expect(settledShortfall(883, 883, false)).toBeNull();
  expect(settledShortfall(0, 0, false)).toBeNull();
});

test("interrupted counts and reduced-motion fades wait for the displayed value", () => {
  expect(settledShortfall(-767, -767, true)).toBeNull();
  expect(settledShortfall(-767, 883, false)).toBeNull();
  expect(settledShortfall(-500, -767, false)).toBeNull();
  expect(settledShortfall(-500, -500, false)).toBe(500);
});
