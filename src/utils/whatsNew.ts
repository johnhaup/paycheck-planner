type Notes = Record<string, string>;

/** `no` is Norwegian in the app; the stores write it `nb` or `no`. */
const ALIASES: Record<string, string[]> = { no: ["no", "nb"] };

const base = (code: string) => code.split("-")[0];

/** The text in the app's language (exact, then by language), else en-US. */
function textFor(notes: Record<string, string>, language: string) {
  if (notes[language]) return notes[language];
  const wanted = ALIASES[base(language)] ?? [base(language)];
  const key = Object.keys(notes).find((code) => wanted.includes(base(code)));
  return notes[key ?? "en-US"] ?? notes["en-US"] ?? "";
}

/**
 * One version's store release notes (`ship/release-notes/<version>.json`, store locale to text) as
 * What's New lines: one per line, without the "• " or "- ", and without the lines another platform's
 * users got ("Android: ..." on iOS); this platform's tag is dropped too.
 */
export function notesFor(notes: Record<string, string> | undefined, language: string, os: "ios" | "android") {
  if (!notes) return [];
  const own = os === "ios" ? "iOS: " : "Android: ";
  const other = os === "ios" ? "Android: " : "iOS: ";
  return textFor(notes, language)
    .split("\n")
    .map((line) => line.trim().replace(/^[•-]\s*/, ""))
    .filter((line) => line && !line.startsWith(other))
    .map((line) => (line.startsWith(own) ? line.slice(own.length) : line));
}

/**
 * Shown on the first launch of a version this device has not seen, when it has notes and the device has
 * Show What's New after updates on. A device with no record (a fresh install, or one from before What's
 * New) is recorded without the sheet. The version is recorded either way, so switching it back on later
 * never brings back a missed version's sheet.
 */
export const shouldShowWhatsNew = (seen: string | undefined, version: string, lines: string[], enabled: boolean) =>
  enabled && seen !== undefined && seen !== version && lines.length > 0;

/**
 * A notes folder's files by version: `./1.2.0.json` is "1.2.0". Only files directly in the folder, so
 * `details/` under `ship/release-notes/` is never a version.
 */
export function notesByVersion(keys: string[], load: (key: string) => Notes) {
  const byVersion: Record<string, Notes> = {};
  for (const key of keys) {
    const version = /^\.\/([^/]+)\.json$/.exec(key)?.[1];
    if (version) byVersion[version] = load(key);
  }
  return byVersion;
}
