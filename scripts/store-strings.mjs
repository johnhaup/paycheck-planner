/**
 * The texts the store flows (ship/screenshots*.yaml, ship/previews, ship/play-promo) tap and wait for, in one app
 * language, as Maestro `-e` variables. The flows match these instead of English, so a run with the device or app
 * in another language shows that language throughout. Each value is a regex (Maestro matches the whole text):
 * literal text is escaped and every %{placeholder} becomes `.*`. The flows' `env:` blocks hold the English values,
 * so a flow run with no variables still works.
 *
 *   import { storeStrings, appLanguage } from "./store-strings.mjs";
 *   storeStrings(appLanguage("de-DE")) // { T_SAVE: "Speichern", ... }
 */
import fs from "fs";
import path from "path";

const LOCALES = path.join(import.meta.dirname, "..", "src", "localization", "locales");

/** The app's locale file for an App Store listing locale (de-DE → de, zh-Hans → zh-Hans, en-GB → en) */
export function appLanguage(listingLocale) {
  if (fs.existsSync(path.join(LOCALES, `${listingLocale}.json`))) return listingLocale;
  const base = listingLocale.split("-")[0];
  if (fs.existsSync(path.join(LOCALES, `${base}.json`))) return base;
  throw new Error(`No app locale for ${listingLocale}`);
}

/** The region a listing without one is shot in (its currency and date formats) */
const REGIONS = {
  ca: "ES", cs: "CZ", da: "DK", el: "GR", fi: "FI", he: "IL", hi: "IN", hr: "HR", hu: "HU", id: "ID", it: "IT",
  ja: "JP", ko: "KR", ms: "MY", no: "NO", pl: "PL", ro: "RO", ru: "RU", sk: "SK", sv: "SE", th: "TH", tr: "TR",
  uk: "UA", vi: "VN", "zh-Hans": "CN", "zh-Hant": "TW",
};

/** -AppleLanguages and -AppleLocale for a listing locale (de-DE → "(de)", "de_DE"; zh-Hant → "(zh-Hant)",
 * "zh_TW"), and `amount` to type a number the way that locale writes it */
export function appleLanguage(locale) {
  const language = appLanguage(locale);
  const [base, region] = locale.split("-");
  const country = region && region.length === 2 ? region : REGIONS[locale] ?? REGIONS[base] ?? base.toUpperCase();
  const amount = (value) =>
    new Intl.NumberFormat(`${base}-${country}-u-nu-latn`, { minimumFractionDigits: 2, useGrouping: false }).format(value).replace(/\s/g, "");
  return { languages: `(${language})`, locale: `${base}_${country}`, amount };
}

const escape = (text) => text.replace(/[\\.*+?^${}()|[\]]/g, "\\$&");

/** A translation as a regex; `values` fills placeholders with literal text, the rest match anything */
function pattern(template, values = {}) {
  return template
    .split(/(%\{\w+\})/)
    .map((part) => {
      const name = part.match(/^%\{(\w+)\}$/)?.[1];
      if (!name) return escape(part);
      return name in values ? escape(values[name]) : ".*";
    })
    .join("");
}

export function storeStrings(language) {
  const strings = JSON.parse(fs.readFileSync(path.join(LOCALES, `${language}.json`), "utf8"));
  const english = JSON.parse(fs.readFileSync(path.join(LOCALES, "en.json"), "utf8"));
  const get = (key) => {
    const value = key.split(".").reduce((node, part) => node?.[part], strings) ?? key.split(".").reduce((node, part) => node?.[part], english);
    if (typeof value !== "string") throw new Error(`${language}: no string ${key}`);
    return value;
  };
  const demo = (key) => get(`demo.${key}`);
  const mark = (key, payee) => pattern(get(`paychecks.${key}`), { payee });

  // The chart's columns: this month's label has its own wording, and matches too in some languages
  const monthBar = pattern(get("paychecks.chartBarLabel"));
  const currentBar = get("paychecks.chartBarCurrentLabel").replace(/%\{\w+\}/g, "X");

  return {
    T_MONTH_BAR: monthBar,
    T_NEXT_MONTH_INDEX: new RegExp(`^${monthBar}$`).test(currentBar) ? "1" : "0",
    T_SETTINGS: pattern(get("screens.settings")),
    T_SCHEDULED: pattern(get("settings.scheduled")),
    T_DARK: pattern(get("settings.dark")),
    T_DARK_START: pattern(get("settings.darkStart")),
    T_TRY_SAMPLE: pattern(get("welcome.trySample")),
    T_THIS_PAYCHECK: pattern(get("payDate.thisPaycheck")),
    T_CHANGE_INTERNET: pattern(get("paychecks.changeAmount"), { payee: demo("internet") }),
    T_AMOUNT_SUBTITLE: pattern(get("amountSheet.subtitle")),
    T_SAVE: pattern(get("common.save")),
    T_CLOSE: pattern(get("common.close")),
    T_MOVE: pattern(get("common.move")),
    T_TAB_PAYCHECKS: pattern(get("tabs.paychecks")),
    T_TAB_INCOME: pattern(get("tabs.income")),
    T_TAB_EXPENSES: pattern(get("tabs.expenses")),
    T_EMERGENCY_FUND: escape(demo("emergencyFund")),
    T_NEXT_PAYDAY: pattern(get("income.nextPayday")),
    T_PER_CHECK: pattern(get("income.perCheck")),
    T_ADJUST_TO_WORKDAY: pattern(get("income.form.adjustToWorkday")),
    // The banner's label has an icon glyph on each side
    T_SHORT: `.*${pattern(get("paychecks.shortAhead"), { source: "Mesa Health" })}.*`,
    T_MOVE_BILL: pattern(get("paychecks.moveBill")),
    T_TO_PAYCHECK: pattern(get("moveBillSheet.toPaycheck")),
    T_CAR_REPAIR: escape(demo("carRepair")),
    T_MARK_INTERNET_PAID: mark("markPaid", demo("internet")),
    T_MARK_INTERNET_UNPAID: mark("markUnpaid", demo("internet")),
    T_MARK_REGISTRATION_PAID: mark("markPaid", demo("carRegistration")),
    T_MARK_REGISTRATION_UNPAID: mark("markUnpaid", demo("carRegistration")),
    T_MARK_EMERGENCY_SET_ASIDE: mark("markSetAside", demo("emergencyFund")),
    T_MARK_EMERGENCY_UNPAID: mark("markUnpaid", demo("emergencyFund")),
  };
}

/** The `-e KEY=value` arguments for maestro */
export function maestroEnvArgs(vars) {
  return Object.entries(vars).flatMap(([key, value]) => ["-e", `${key}=${value}`]);
}
