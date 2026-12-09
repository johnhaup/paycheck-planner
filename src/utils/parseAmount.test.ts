import { expect, test } from "bun:test";

import { parseAmount } from "@/utils/parseAmount";

test("Latin amounts read as before", () => {
  expect(parseAmount("85")).toBe(85);
  expect(parseAmount("84.99")).toBe(84.99);
  expect(parseAmount(" 1,234.50 ")).toBe(1234.5);
  expect(parseAmount(".5")).toBe(0.5);
  expect(parseAmount("5.")).toBe(5);
});

test("a decimal comma is the decimal separator", () => {
  expect(parseAmount("84,99")).toBe(84.99);
});

test("native digits read as their values", () => {
  expect(parseAmount("٨٥")).toBe(85);
  expect(parseAmount("٨٤٫٩٩")).toBe(84.99);
  expect(parseAmount("١٬٢٧٠٫١٥")).toBe(1270.15);
  expect(parseAmount("۸۵")).toBe(85);
  expect(parseAmount("८५.५")).toBe(85.5);
  expect(parseAmount("৮৫")).toBe(85);
  expect(parseAmount("８５")).toBe(85);
});

test("bidi marks a right-to-left keyboard adds are ignored", () => {
  expect(parseAmount("\u200f85")).toBe(85);
  expect(parseAmount("\u200e84.99\u061c")).toBe(84.99);
});

test("anything else is not an amount", () => {
  expect(parseAmount("")).toBeNaN();
  expect(parseAmount("12abc")).toBeNaN();
  expect(parseAmount("-5")).toBeNaN();
  expect(parseAmount("1.2.3")).toBeNaN();
});
