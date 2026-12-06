import { expect, test } from "bun:test";

import { notesByVersion, notesFor, shouldShowWhatsNew } from "@/utils/whatsNew";
import { supportMailUrl } from "@/utils/appInfo";

const NOTES = {
  "en-US": "• Faster paychecks\n- iOS: Liquid Glass tabs\n- Android: Material tabs\n\n",
  "de-DE": "• Schneller",
  "pt-BR": "• Mais rápido",
  no: "• Raskere",
};

test("lines lose their bullet and the other platform's lines", () => {
  expect(notesFor(NOTES, "en", "ios")).toEqual(["Faster paychecks", "Liquid Glass tabs"]);
  expect(notesFor(NOTES, "en", "android")).toEqual(["Faster paychecks", "Material tabs"]);
});

test("the app's language matches the store locale, else en-US", () => {
  expect(notesFor(NOTES, "de", "ios")).toEqual(["Schneller"]);
  expect(notesFor(NOTES, "pt-BR", "ios")).toEqual(["Mais rápido"]);
  expect(notesFor(NOTES, "no", "ios")).toEqual(["Raskere"]);
  expect(notesFor(NOTES, "ja", "ios")).toEqual(["Faster paychecks", "Liquid Glass tabs"]);
  expect(notesFor(undefined, "en", "ios")).toEqual([]);
});

test("shown once after an update, never on a fresh install", () => {
  expect(shouldShowWhatsNew(undefined, "1.2.0", ["x"], true)).toBe(false);
  expect(shouldShowWhatsNew("1.2.0", "1.2.0", ["x"], true)).toBe(false);
  expect(shouldShowWhatsNew("1.1.0", "1.2.0", ["x"], true)).toBe(true);
  expect(shouldShowWhatsNew("1.1.0", "1.2.0", [], true)).toBe(false);
});

test("never shown with Show What's New after updates off", () => {
  expect(shouldShowWhatsNew("1.1.0", "1.2.0", ["x"], false)).toBe(false);
});

const FILES: Record<string, Record<string, string>> = {
  "./1.2.0.json": { "en-US": "- Highlight" },
  "./1.3.0.json": { "en-US": "- Next" },
  "./details/1.2.0.json": { "en-US": "- A detail" },
  "./README.md": { "en-US": "-" },
};
const load = (key: string) => FILES[key];

test("each notes file is a version, a file in details/ never is", () => {
  expect(notesByVersion(Object.keys(FILES), load)).toEqual({
    "1.2.0": { "en-US": "- Highlight" },
    "1.3.0": { "en-US": "- Next" },
  });
});

test("details: a version with no file, or none for this platform, has no lines", () => {
  const files: Record<string, Record<string, string>> = {
    "./1.2.0.json": { "en-US": "- Faster search\n- Android: Material sheet", "de-DE": "- Schnellere Suche" },
    "./1.3.0.json": { "en-US": "- iOS: Glass tabs" },
  };
  const details = notesByVersion(Object.keys(files), (key) => files[key]);
  expect(notesFor(details["1.2.0"], "en", "ios")).toEqual(["Faster search"]);
  expect(notesFor(details["1.2.0"], "en", "android")).toEqual(["Faster search", "Material sheet"]);
  expect(notesFor(details["1.2.0"], "de", "ios")).toEqual(["Schnellere Suche"]);
  expect(notesFor(details["1.2.0"], "ja", "ios")).toEqual(["Faster search"]);
  expect(notesFor(details["1.3.0"], "en", "android")).toEqual([]);
  expect(notesFor(details["1.4.0"], "en", "ios")).toEqual([]);
});

test("the support email carries version, build and OS", () => {
  const url = supportMailUrl("Help", "1.2.0", "31", "iOS 27.1");
  expect(url.startsWith("mailto:haupenbusiness@gmail.com?subject=Help&body=")).toBe(true);
  expect(decodeURIComponent(url.split("body=")[1])).toBe("\n\n\nPaycheck Planner 1.2.0 (31)\niOS 27.1");
});
