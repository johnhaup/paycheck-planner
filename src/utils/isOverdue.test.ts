import { expect, test } from "bun:test";
import { isOverdue } from "@/utils/isOverdue";

test("only dates before today in the local calendar are overdue", () => {
  const today = new Date(2027, 0, 1, 23, 59);
  expect(isOverdue(new Date(2026, 11, 31), today)).toBe(true);
  expect(isOverdue(new Date(2027, 0, 1), today)).toBe(false);
  expect(isOverdue(new Date(2027, 0, 2), today)).toBe(false);
  expect(isOverdue(undefined, today)).toBe(false);
});
