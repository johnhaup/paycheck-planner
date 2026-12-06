import type { SyncConfig } from "@johnhaup/expo-cloud-sync";
import { IMPORTED_SETTING } from "@/db/legacyImport";
import { SCHEMA_VERSION } from "@/db/migrations";
import { WHATS_NEW_SETTING } from "@/db/settings";

/**
 * Settings that belong to this phone and never sync: Pro is re-asked from the store on every device,
 * reminders need this phone's notification permission, the language reloads into RTL, the theme
 * follows the phone, the legacy import ran once on this install and What's New (shown once, and whether
 * it shows at all) is per device.
 */
export const DEVICE_SETTINGS = [
  "pro",
  IMPORTED_SETTING,
  WHATS_NEW_SETTING,
  "whatsNew.enabled",
  "language",
  "themeMode",
  "reminders.enabled",
  "reminders.daysBefore",
  "reminders.hour",
  "reminders.minute",
  "reminders.unpaidEnabled",
];

/** Settings that describe the budget and follow it to every device. */
export const SYNCED_SETTINGS = ["currency", "hideCents", "autoMarkPaidOnLinkTap"];

/** What syncs (iCloud on iOS, Google Drive on Android). Parents before children. Migrations on these tables are additive only. */
export const SYNC_CONFIG: SyncConfig = {
  app: "paycheck-planner",
  schemaVersion: SCHEMA_VERSION,
  tables: [
    { name: "income_sources" },
    { name: "expenses" },
    { name: "assignments" },
    { name: "paycheck_overrides" },
    { name: "settings", key: "key", tombstone: null, excludeKeys: DEVICE_SETTINGS },
  ],
};
