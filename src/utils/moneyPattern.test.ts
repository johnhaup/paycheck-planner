import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { formatParts, formatWithPattern, readMoneyPattern } from "./moneyPattern";
import { closeAmount } from "./rtlAmount";

const TAGS = readdirSync("src/localization/locales")
  .filter((file) => file.endsWith(".json"))
  .map((file) => file === "ar.json" ? "ar-u-nu-latn" : file.slice(0, -5))
  .concat("ar-EG", "en-IN", "de-DE", "bn-BD");

for (const tag of TAGS) {
  test(`counting matches resting money in ${tag}`, () => {
    for (const currency of ["USD", "EUR", "JPY", "KWD", "INR"]) {
      for (const hide of [true, false]) {
        const formatter = new Intl.NumberFormat(tag, {
          style: "currency", currency,
          ...(hide ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
        });
        const format = (n: number) => closeAmount(formatter.format(n));
        const pattern = readMoneyPattern(format);
        for (const n of [0, 5, 12.5, 999.99, 1000, 1234.56, 12345.67, 1234567.89]) {
          expect(formatWithPattern(n, pattern)).toBe(format(n));
          if (n) expect(formatWithPattern(-n, pattern)).toBe(format(-n));
        }
      }
    }
  });
}

test("hero splits at the decimal and keeps the trailing currency with cents", () => {
  for (const tag of ["en-US", "de-DE"]) {
    const { format } = new Intl.NumberFormat(tag, { style: "currency", currency: "EUR" });
    const text = format(-1234.56);
    const index = text.lastIndexOf(tag === "de-DE" ? "," : ".");
    expect(formatParts(-1234.56, readMoneyPattern(format))).toEqual({
      whole: text.slice(0, index), cents: text.slice(index),
    });
  }
});
