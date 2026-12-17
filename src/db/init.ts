import type { SQLiteDatabase } from "expo-sqlite";
import { installSync } from "@johnhaup/expo-cloud-sync";
import type { StoreApi } from "zustand";
import { loadBudget, saveBudgetChanges } from "@/db/budget";
import { readLegacyValue } from "@/db/legacyAsyncStorage";
import { importLegacyStore } from "@/db/legacyImport";
import { migrate } from "@/db/migrations";
import { readSettings, SETTINGS_STORES, storeSettings, writeSetting, type SettingsStoreName } from "@/db/settings";
import { SYNC_CONFIG } from "@/db/sync";
import { hasLaunchFlag } from "@/services/launchArguments";
import { IS_STORE_DEMO, useProStore } from "@/services/pro";
import { checkWhatsNew } from "@/services/whatsNew";
import { useStore } from "@/store";
import { syncLayoutDirection, useLocaleStore } from "@/stores/localeStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { useThemeStore } from "@/stores/themeStore";
import { useTourStore } from "@/stores/tourStore";
import { initialTourSeen } from "@/utils/tour";

const SETTINGS_STORE_APIS: Record<SettingsStoreName, StoreApi<object>> = {
  theme: useThemeStore,
  notifications: useNotificationStore,
  locale: useLocaleStore,
  pro: useProStore,
  tour: useTourStore,
};

/** Launched with it (the Maestro flows, the screen catalog, the store screenshots) neither tour runs */
const SKIP_TIPS = IS_STORE_DEMO || hasLaunchFlag("skipTips");

let unsubscribers: (() => void)[] = [];
/** True while the stores are filled from the database, so the fill is not written back and re-stamped. */
let loading = false;

function guarded(write: () => void) {
  try {
    write();
  } catch (error) {
    console.warn("Could not save to the database", error);
  }
}

/**
 * `SQLiteProvider`'s `onInit`. Keep it module-level: the provider reruns `onInit` whenever its identity
 * changes, on the same connection, and two runs at once crash with "cannot start a transaction within a
 * transaction". Fills the stores before the first screen renders, then writes every change through.
 */
export async function initDatabase(db: SQLiteDatabase) {
  await migrate(db);
  await installSync(db, SYNC_CONFIG);
  await importLegacyStore(db, readLegacyValue);

  loadStores(db);
  guarded(() => checkWhatsNew(db));
  guarded(() => decideTours(db));

  unsubscribers.forEach((unsubscribe) => unsubscribe());
  unsubscribers = [
    useStore.subscribe((next, prev) => {
      if (!loading) guarded(() => saveBudgetChanges(db, prev, next));
    }),
    ...Object.entries(SETTINGS_STORE_APIS).map(([name, store]) =>
      store.subscribe((next, prev) => {
        if (loading) return;
        const nextFields = next as Record<string, unknown>;
        const prevFields = prev as Record<string, unknown>;
        for (const [field, key] of Object.entries(SETTINGS_STORES[name as SettingsStoreName].fields)) {
          if (nextFields[field] !== prevFields[field]) guarded(() => writeSetting(db, key, nextFields[field]));
        }
      })
    ),
  ];

  void syncLayoutDirection();
}

/**
 * Fills the stores from the database: at launch, and again when sync has written rows from another
 * device. Never written back: re-stamping synced rows would send them back and forth between devices.
 */
export function loadStores(db: SQLiteDatabase) {
  loading = true;
  try {
    useStore.setState(loadBudget(db));
    const settings = readSettings(db);
    for (const [name, store] of Object.entries(SETTINGS_STORE_APIS)) {
      store.setState(storeSettings(settings, name as SettingsStoreName));
    }
  } finally {
    loading = false;
  }
}

/**
 * The first launch with no tour rows decides them from what is on the device now: an income source means
 * the app was in use before the tours existed. Both rows are written, false too, so the next launch is not
 * taken for an update. Erase all data leaves them alone.
 */
function decideTours(db: SQLiteDatabase) {
  const { fields } = SETTINGS_STORES.tour;
  if (!SKIP_TIPS && fields.paychecksSeen in readSettings(db)) return;
  const seen = initialTourSeen(useStore.getState().incomeSources.length > 0, SKIP_TIPS);
  writeSetting(db, fields.paychecksSeen, seen.paychecksSeen);
  writeSetting(db, fields.settingsSeen, seen.settingsSeen);
  useTourStore.setState(seen);
}
