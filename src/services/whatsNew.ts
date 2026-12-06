import { Platform } from "react-native";
import * as Application from "expo-application";
import type { SQLiteDatabase } from "expo-sqlite";
import { create } from "zustand";
import { readSettings, WHATS_NEW_SETTING, writeSetting } from "@/db/settings";
import { getLanguage } from "@/stores/localeStore";
import { useThemeStore } from "@/stores/themeStore";
import { notesByVersion, notesFor, shouldShowWhatsNew } from "@/utils/whatsNew";

// Every file the runner writes is bundled with no import line to add. Not recursive, so `details/` is
// never read as a version. `details/` holds a `.gitkeep`: Metro needs the folder to exist.
const highlights = require.context("../../ship/release-notes", false, /\.json$/);
const details = require.context("../../ship/release-notes/details", false, /\.json$/);

/** The store release notes: the one to three changes most users care about. */
const HIGHLIGHTS = notesByVersion(highlights.keys(), highlights);
/** Every other change a user can notice, behind the sheet's Details. Absent for most versions. */
const DETAILS = notesByVersion(details.keys(), details);

const APP_VERSION = Application.nativeApplicationVersion ?? "";
const OS = Platform.OS === "android" ? "android" : "ios";

/** This version's highlights in the app's language, one line each. */
export function whatsNewLines(language: string = getLanguage()) {
  return notesFor(HIGHLIGHTS[APP_VERSION], language, OS);
}

/** This version's details in the app's language; empty when there are none for this platform. */
export function whatsNewDetails(language: string = getLanguage()) {
  return notesFor(DETAILS[APP_VERSION], language, OS);
}

/** True once the launch has decided the sheet is due; the root layout opens it after the launch animation. */
export const useWhatsNewStore = create<{ due: boolean }>()(() => ({ due: false }));

/** Run once the stores are loaded (the language and the switch decide). Records this version as seen either way. */
export function checkWhatsNew(db: SQLiteDatabase) {
  if (!APP_VERSION) return;
  const seen = readSettings(db)[WHATS_NEW_SETTING];
  if (seen === APP_VERSION) return;
  writeSetting(db, WHATS_NEW_SETTING, APP_VERSION);
  const enabled = useThemeStore.getState().showWhatsNew;
  if (shouldShowWhatsNew(typeof seen === "string" ? seen : undefined, APP_VERSION, whatsNewLines(), enabled)) {
    useWhatsNewStore.setState({ due: true });
  }
}
