import { expect, test } from "bun:test";
import { shortfallTransition } from "@/utils/shortfallTransition";

test("mount and unchanged visibility leave the line alone", () => {
  for (const present of [true, false]) {
    expect(shortfallTransition(present, null, false, 0)).toBe("idle");
    expect(shortfallTransition(present, present, false, 1)).toBe("idle");
  }
});

test("show and dismiss spring only in the expanded header and skip all motion when reduced", () => {
  for (const present of [true, false]) {
    expect(shortfallTransition(present, !present, false, 0)).toBe("spring");
    expect(shortfallTransition(present, !present, false, 0.5)).toBe("fade");
    expect(shortfallTransition(present, !present, true, 0)).toBe("instant");
    expect(shortfallTransition(present, !present, true, 1)).toBe("instant");
  }
});
