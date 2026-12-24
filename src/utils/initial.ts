// One whole character as the user sees it: a flag (two regional indicators), or a code point with
// everything that attaches to it (combining marks and variation selectors, skin tones, emoji tag
// sequences, and whatever a zero-width joiner glues on). Hermes has no Intl.Segmenter.
const FIRST_CHARACTER =
  /^(?:[\u{1F1E6}-\u{1F1FF}]{2}|.(?:[\p{M}\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]|‍.)*)/u;

/** What a letter tile draws for a name: its first whole character, upper-cased, or "?" for none. */
export function initial(name: string): string {
  return name.trim().match(FIRST_CHARACTER)?.[0].toUpperCase() || "?";
}
