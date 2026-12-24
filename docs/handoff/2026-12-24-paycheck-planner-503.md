# #503 Letter tile shows a broken glyph for a name that starts with an emoji

## What changed
- New `src/utils/initial.ts`: `initial(name)` returns the first whole character of the trimmed
  name, upper-cased, or "?" when there is none. One regex covers surrogate pairs, flags (two
  regional indicators), skin tones, variation selectors and combining marks, keycaps, tag
  sequences (subdivision flags) and ZWJ sequences. Hermes has no `Intl.Segmenter`, hence the regex.
- `AppLetterTile` (expense and income rows) and `IconPicker`'s first Icon choice call it instead
  of `label.trim().charAt(0)`, which cut an emoji's surrogate pair in half.
- `src/utils/initial.test.ts`: plain name, emoji-first, ZWJ family, flag, skin tone, keycap,
  empty and only-spaces ("?").

## Verified
- `bun run typecheck`, `bun run lint`, `bun run test` (223 pass).
- Runner 1 dev build on Metro, fresh install, scratch Maestro flow: income "🏥 Mercy" shows 🏥 in
  its Income tile; bills "🚗 Car loan", "👨‍👩‍👧 Daycare", "🇺🇸 Taxes" each show one whole emoji in
  the Expenses tile and as the first Icon choice in the form while typing. Dark and Light. No "?".
- Not run on Android: same JS, nothing platform-specific.

## Pitfalls
- Maestro `inputText` types emoji (ZWJ and flags too) on the iOS simulator fine.
- After a few adds iOS shows the "Enjoying Paycheck Planner?" rating prompt, which hides the tab
  bar from Maestro; a scratch flow that continues needs `tapOn: "Not Now"` with `optional: true`.
