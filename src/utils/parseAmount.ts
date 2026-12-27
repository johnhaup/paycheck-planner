/** The zero of each digit set a system number pad can type in the app's languages */
const ZEROS = [
  0x0660, // Arabic-Indic (ar)
  0x06f0, // Extended Arabic-Indic (ur)
  0x0966, // Devanagari (hi, mr)
  0x09e6, // Bengali (bn)
  0x0a66, // Gurmukhi (pa)
  0x0ae6, // Gujarati (gu)
  0x0b66, // Oriya (or)
  0x0be6, // Tamil (ta)
  0x0c66, // Telugu (te)
  0x0ce6, // Kannada (kn)
  0x0d66, // Malayalam (ml)
  0x0e50, // Thai (th)
  0xff10, // Fullwidth (ja, zh)
];

/** Whole digits in groups: 1,850 and 1,234,567, or India's 12,34,567 */
function isGrouped(whole: string, group: string): boolean {
  return whole.split(group).every((part, index, parts) => {
    if (!/^\d+$/.test(part)) return false;
    if (index === 0) return parts.length > 1 && part.length <= 3 && part[0] !== "0";
    return index === parts.length - 1 ? part.length === 3 : part.length === 2 || part.length === 3;
  });
}

/**
 * A typed amount as a number, NaN when it is not one. `parseFloat` alone reads only Latin digits and a
 * point: Arabic's number pad types "٨٥" (NaN, so Save did nothing), Urdu's puts a right-to-left mark before
 * "85" (NaN) and German's types "84,99" (84).
 *
 * `decimals` is the currency's minor unit (2 for USD, 0 for JPY). An amount finer than that is not money
 * and is NaN too: saved as typed, 45.555 showed as $45.56 while the totals added 45.555 (#502).
 *
 * `decimal` is the locale's decimal separator; the other of "." and "," groups thousands there. A pasted
 * "1,850" is 1850 in English and "1.850" is 1850 in German: read as a decimal with a spare zero, both were
 * saved as 1.85 (#530). With both in one amount the last one is the decimal separator in any locale.
 */
export function parseAmount(
  text: string,
  decimals: number,
  decimal: "." | ",",
  storedAmount?: number,
): number {
  // An unchanged edit can retain precision from the currency it was saved under.
  if (storedAmount !== undefined && text === String(storedAmount).replace(".", decimal)) {
    return storedAmount;
  }
  let latin = "";
  // Bidi marks and other invisible format characters
  for (const char of text.replace(/\p{Cf}/gu, "").trim()) {
    const code = char.codePointAt(0)!;
    const zero = ZEROS.find((z) => code >= z && code <= z + 9);
    latin += zero === undefined ? char : String(code - zero);
  }
  // Arabic's own decimal separator, then its thousands separator
  latin = latin.replace(/٫/g, ".").replace(/٬/g, "");
  const other = decimal === "." ? "," : ".";
  if (latin.includes(".") && latin.includes(",")) {
    const last = latin.lastIndexOf(".") > latin.lastIndexOf(",") ? "." : ",";
    const [whole, ...fractions] = latin.split(last);
    if (fractions.length > 1 || !isGrouped(whole, last === "." ? "," : ".")) return NaN;
    latin = `${whole.replace(/[.,]/g, "")}.${fractions[0]}`;
  } else if (isGrouped(latin, other)) {
    latin = latin.split(other).join("");
  } else {
    // "84.99" on a decimal-comma phone (or "84,99" on a decimal-point one) cannot be thousands, so it is
    // a decimal; "0,850" or "1,8500" there is neither for certain
    if (latin.includes(other) && latin.split(other)[1].length > decimals) return NaN;
    latin = latin.replace(",", ".");
  }
  if (!/^\d*\.?\d+$|^\d+\.$/.test(latin)) return NaN;
  const fraction = (latin.split(".")[1] ?? "").replace(/0+$/, "");
  return fraction.length > decimals ? NaN : parseFloat(latin);
}
