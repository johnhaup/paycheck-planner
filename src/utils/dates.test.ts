import { expect, mock, test } from "bun:test";

let tag = "en-US";
mock.module("@/stores/localeStore", () => ({ getLocaleTag: () => tag }));

const { formatMonthLong, formatMonthShort } = await import("@/utils/dates");

const dec = new Date(2026, 11, 11);
const jan = new Date(2027, 0, 8);

// ar-SA defaults to the Hijri calendar: December and January both fell in رجب (#351)
test("ar-SA names Gregorian months with Arabic-Indic digits", () => {
  tag = "ar-SA";
  expect(formatMonthShort(dec)).not.toBe(formatMonthShort(jan));
  expect(formatMonthLong(dec, true)).toBe("ديسمبر ٢٠٢٦");
});

test("th-TH shows the Gregorian year, not the Buddhist era", () => {
  tag = "th-TH";
  expect(formatMonthLong(dec, true)).toContain("2026");
});

test("a tag that already has a Unicode extension keeps it", () => {
  tag = "ar-u-nu-latn";
  expect(formatMonthLong(dec, true)).toBe("ديسمبر 2026");
});
