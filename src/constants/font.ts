/**
 * The app's one typeface, embedded by the `expo-font` config plugin in `app.json` (regular, semibold, bold, extrabold).
 * iOS registers the four files as one family named "Manrope"; Android gets a font resource family of the same name
 * with each file at its weight, so `fontWeight` picks the real face on both instead of a faked bold.
 * Scripts Manrope lacks (Arabic, Indic, Thai, CJK, Hebrew) fall back to the system font per glyph.
 */
export const FONT_FAMILY = "Manrope";
