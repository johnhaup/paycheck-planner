import { expect, test } from "bun:test";

import { parseAmount } from "@/utils/parseAmount";

test("Latin amounts read as before", () => {
  expect(parseAmount("85", 2, ".")).toBe(85);
  expect(parseAmount("84.99", 2, ".")).toBe(84.99);
  expect(parseAmount(" 1,234.50 ", 2, ".")).toBe(1234.5);
  expect(parseAmount(".5", 2, ".")).toBe(0.5);
  expect(parseAmount("5.", 2, ".")).toBe(5);
});

test("a decimal comma is the decimal separator", () => {
  expect(parseAmount("84,99", 2, ",")).toBe(84.99);
  expect(parseAmount("84,5", 2, ",")).toBe(84.5);
  expect(parseAmount("1,850", 2, ",")).toBe(1.85);
  expect(parseAmount("12,345", 2, ",")).toBeNaN();
  expect(parseAmount("1,255", 3, ",")).toBe(1.255);
});

test("a comma groups thousands where the decimal separator is a point (#530)", () => {
  expect(parseAmount("1,850", 2, ".")).toBe(1850);
  expect(parseAmount("1,200", 2, ".")).toBe(1200);
  expect(parseAmount("1,000", 2, ".")).toBe(1000);
  expect(parseAmount("2,500", 2, ".")).toBe(2500);
  expect(parseAmount("1,234", 2, ".")).toBe(1234);
  expect(parseAmount("12,345", 2, ".")).toBe(12345);
  expect(parseAmount("1,234,567", 2, ".")).toBe(1234567);
  expect(parseAmount("12,34,567", 2, ".")).toBe(1234567);
  expect(parseAmount("1,234.50", 2, ".")).toBe(1234.5);
  expect(parseAmount("1,850", 0, ".")).toBe(1850);
});

test("a point groups thousands where the decimal separator is a comma", () => {
  expect(parseAmount("1.850", 2, ",")).toBe(1850);
  expect(parseAmount("1.200", 2, ",")).toBe(1200);
  expect(parseAmount("1.000", 2, ",")).toBe(1000);
  expect(parseAmount("12.345", 2, ",")).toBe(12345);
  expect(parseAmount("1.234,50", 2, ",")).toBe(1234.5);
  expect(parseAmount("1.234.567,89", 2, ",")).toBe(1234567.89);
});

test("with both separators the last one is the decimal separator in any locale", () => {
  expect(parseAmount("1,234.50", 2, ",")).toBe(1234.5);
  expect(parseAmount("1.234,50", 2, ".")).toBe(1234.5);
});

test("one separator that cannot group thousands is the decimal separator", () => {
  expect(parseAmount("84,99", 2, ".")).toBe(84.99);
  expect(parseAmount("84.99", 2, ",")).toBe(84.99);
  expect(parseAmount("1234.5", 2, ",")).toBe(1234.5);
  expect(parseAmount("0,85", 2, ".")).toBe(0.85);
});

test("separators the app cannot read for certain are refused", () => {
  expect(parseAmount("1,85,0", 2, ".")).toBeNaN();
  expect(parseAmount("1,2345", 2, ".")).toBeNaN();
  expect(parseAmount("1234,567", 2, ".")).toBeNaN();
  expect(parseAmount("0,850", 2, ".")).toBeNaN();
  expect(parseAmount("1,8500", 2, ".")).toBeNaN();
  expect(parseAmount("0.850", 2, ",")).toBeNaN();
  expect(parseAmount("1,,850", 2, ".")).toBeNaN();
  expect(parseAmount(",850", 2, ".")).toBeNaN();
  expect(parseAmount("1,850,", 2, ".")).toBeNaN();
  expect(parseAmount("1,23.4,5", 2, ".")).toBeNaN();
  expect(parseAmount("1.234.50", 2, ".")).toBeNaN();
  expect(parseAmount("1,234,50", 2, ",")).toBeNaN();
  expect(parseAmount("12,34.50", 2, ".")).toBeNaN();
  expect(parseAmount("1.850,123", 2, ",")).toBeNaN();
});

test("native digits read as their values", () => {
  expect(parseAmount("٨٥", 2, ".")).toBe(85);
  expect(parseAmount("٨٤٫٩٩", 2, ".")).toBe(84.99);
  expect(parseAmount("١٬٢٧٠٫١٥", 2, ".")).toBe(1270.15);
  expect(parseAmount("۸۵", 2, ".")).toBe(85);
  expect(parseAmount("८५.५", 2, ".")).toBe(85.5);
  expect(parseAmount("৮৫", 2, ".")).toBe(85);
  expect(parseAmount("８５", 2, ".")).toBe(85);
});

test("bidi marks a right-to-left keyboard adds are ignored", () => {
  expect(parseAmount("\u200f85", 2, ".")).toBe(85);
  expect(parseAmount("\u200e84.99\u061c", 2, ".")).toBe(84.99);
});

test("anything else is not an amount", () => {
  expect(parseAmount("", 2, ".")).toBeNaN();
  expect(parseAmount("12abc", 2, ".")).toBeNaN();
  expect(parseAmount("-5", 2, ".")).toBeNaN();
  expect(parseAmount("1.2.3", 2, ".")).toBeNaN();
});

test("an amount finer than the currency's minor unit is not an amount", () => {
  expect(parseAmount("45.555", 2, ".")).toBeNaN();
  expect(parseAmount("0.005", 2, ".")).toBeNaN();
  expect(parseAmount("0.001", 2, ".")).toBeNaN();
  expect(parseAmount("٤٥٫٥٥٥", 2, ".")).toBeNaN();
  expect(parseAmount("45.56", 2, ".")).toBe(45.56);
  expect(parseAmount("45.560", 2, ".")).toBe(45.56);
});

test("a zero-decimal currency takes whole amounts only", () => {
  expect(parseAmount("100.5", 0, ".")).toBeNaN();
  expect(parseAmount("100", 0, ".")).toBe(100);
  expect(parseAmount("100.", 0, ".")).toBe(100);
  expect(parseAmount("100.00", 0, ".")).toBe(100);
});

test("a three-decimal currency keeps its third decimal", () => {
  expect(parseAmount("1.255", 3, ".")).toBe(1.255);
  expect(parseAmount("1.2555", 3, ".")).toBeNaN();
});

test("preserves an unchanged stored amount under a lower-precision currency", () => {
  expect(parseAmount("480.25", 0, ".", 480.25)).toBe(480.25);
  expect(parseAmount("480,25", 0, ",", 480.25)).toBe(480.25);
  expect(parseAmount("480.5", 0, ".", 480.25)).toBeNaN();
  expect(parseAmount("480.25", 0, ".")).toBeNaN();
  expect(parseAmount("481", 0, ".", 480.25)).toBe(481);
});
