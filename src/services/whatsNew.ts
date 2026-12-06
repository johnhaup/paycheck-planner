import { Platform } from "react-native";
import * as Application from "expo-application";
import type { SQLiteDatabase } from "expo-sqlite";
import { create } from "zustand";
import { readSettings, WHATS_NEW_SETTING, writeSetting } from "@/db/settings";
import { getLanguage } from "@/stores/localeStore";
import { notesFor, shouldShowWhatsNew } from "@/utils/whatsNew";
import v110 from "@ship/release-notes/1.1.0.json";
import v120 from "@ship/release-notes/1.2.0.json";

/** Each version's store release notes. A new `ship/release-notes/<version>.json` needs its line here. */
const RELEASE_NOTES: Record<string, Record<string, string>> = { "1.1.0": v110, "1.2.0": v120 };

const APP_VERSION = Application.nativeApplicationVersion ?? "";

/** This version's notes in the app's language, one line each. */
export function whatsNewLines(language: string = getLanguage()) {
  return notesFor(RELEASE_NOTES[APP_VERSION], language, Platform.OS === "android" ? "android" : "ios");
}

/** True once the launch has decided the sheet is due; the root layout opens it after the launch animation. */
export const useWhatsNewStore = create<{ due: boolean }>()(() => ({ due: false }));

/** Run once the stores are loaded (the language decides the notes). Records this version as seen either way. */
export function checkWhatsNew(db: SQLiteDatabase) {
  if (!APP_VERSION) return;
  const seen = readSettings(db)[WHATS_NEW_SETTING];
  if (seen === APP_VERSION) return;
  writeSetting(db, WHATS_NEW_SETTING, APP_VERSION);
  if (shouldShowWhatsNew(typeof seen === "string" ? seen : undefined, APP_VERSION, whatsNewLines())) {
    useWhatsNewStore.setState({ due: true });
  }
}
