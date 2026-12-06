import { expect, test } from "bun:test";

import { notesFor, shouldShowWhatsNew } from "@/utils/whatsNew";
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
  expect(shouldShowWhatsNew(undefined, "1.2.0", ["x"])).toBe(false);
  expect(shouldShowWhatsNew("1.2.0", "1.2.0", ["x"])).toBe(false);
  expect(shouldShowWhatsNew("1.1.0", "1.2.0", ["x"])).toBe(true);
  expect(shouldShowWhatsNew("1.1.0", "1.2.0", [])).toBe(false);
});

test("the support email carries version, build and OS", () => {
  const url = supportMailUrl("Help", "1.2.0", "31", "iOS 27.1");
  expect(url.startsWith("mailto:haupenbusiness@gmail.com?subject=Help&body=")).toBe(true);
  expect(decodeURIComponent(url.split("body=")[1])).toBe("\n\n\nPaycheck Planner 1.2.0 (31)\niOS 27.1");
});
