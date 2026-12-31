import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(import.meta.dir, "locales");
const placeholders = (text: string) => [...text.matchAll(/%\{(\w+)\}/g)].map((match) => match[1]).sort();

function leaves(value: unknown, prefix = ""): Record<string, string> {
  if (typeof value === "string") return { [prefix]: value };
  return Object.assign(
    {},
    ...Object.entries(value as Record<string, unknown>).map(([key, child]) => leaves(child, prefix ? `${prefix}.${key}` : key))
  );
}

// Only the keys checked so far: older ones are missing in some locales and fall back to English
const CHECKED = [
  "tour.",
  "settings.showTipsAgain",
  "moveBillSheet.alreadyHasBill",
  "expenses.flex.",
  "paychecks.plannedOf",
  "amountSheet.flexHint",
];
const en = Object.fromEntries(
  Object.entries(leaves(JSON.parse(readFileSync(join(DIR, "en.json"), "utf8")))).filter(([key]) =>
    CHECKED.some((prefix) => key.startsWith(prefix))
  )
);
const locales = readdirSync(DIR).filter((file) => file.endsWith(".json") && file !== "en.json");

test.each(locales)("%s has the checked keys of en.json, with the same placeholders", (file) => {
  const strings = leaves(JSON.parse(readFileSync(join(DIR, file), "utf8")));
  for (const [key, text] of Object.entries(en)) {
    expect({ key, has: key in strings }).toEqual({ key, has: true });
    expect({ key, placeholders: placeholders(strings[key]) }).toEqual({ key, placeholders: placeholders(text) });
  }
});
