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

/**
 * A typed amount as a number, NaN when it is not one. `parseFloat` alone reads only Latin digits and a
 * point: Arabic's number pad types "٨٥" (NaN, so Save did nothing), Urdu's puts a right-to-left mark before
 * "85" (NaN) and German's types "84,99" (84).
 *
 * `decimals` is the currency's minor unit (2 for USD, 0 for JPY). An amount finer than that is not money
 * and is NaN too: saved as typed, 45.555 showed as $45.56 while the totals added 45.555 (#502).
 */
export function parseAmount(text: string, decimals: number): number {
  let latin = "";
  // Bidi marks and other invisible format characters
  for (const char of text.replace(/\p{Cf}/gu, "").trim()) {
    const code = char.codePointAt(0)!;
    const zero = ZEROS.find((z) => code >= z && code <= z + 9);
    latin += zero === undefined ? char : String(code - zero);
  }
  // Arabic's own decimal separator, then its thousands separator
  latin = latin.replace(/٫/g, ".").replace(/٬/g, "");
  // A comma is the decimal separator unless a point already is
  latin = latin.includes(".") ? latin.replace(/,/g, "") : latin.replace(",", ".");
  if (!/^\d*\.?\d+$|^\d+\.$/.test(latin)) return NaN;
  const fraction = (latin.split(".")[1] ?? "").replace(/0+$/, "");
  return fraction.length > decimals ? NaN : parseFloat(latin);
}
