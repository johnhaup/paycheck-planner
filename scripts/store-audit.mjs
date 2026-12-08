/**
 * Reads both stores and compares them with the repo (`bun store:audit [ios|android]`). Changes nothing: the Play
 * edit it opens to read is deleted, never committed.
 *
 *   App Store, every listing locale: name, subtitle, privacy URL (app info); description, keywords, promotional text,
 *   support and marketing URL, What's New unless it is the app's first version (the version open for edits, else the
 *   newest), plus the screenshot and preview sets of that version. Odia has no Play listing (Play lacks the language).
 *   Google Play, every listing locale Play has: title, short and full description, and the release notes of every
 *   track release for this version.
 *
 * Prints one line per mismatch and exits 1 when there is any.
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { loadReleaseNotes, loadShipConfig } from "@johnhaup/expo-local-ship/src/store/config";
import { apiKeyPath } from "@johnhaup/expo-local-ship/src/store/appstore";
import { loadAscConfig } from "@johnhaup/expo-local-ship/src/submit";

/** expo-local-ship's App Store → Play locale map (googlePlay.ts, not exported) */
const PLAY_LOCALES = {
  "ar-SA": "ar", cs: "cs-CZ", da: "da-DK", el: "el-GR", "es-MX": "es-419", fi: "fi-FI", he: "iw-IL", hi: "hi-IN",
  hu: "hu-HU", it: "it-IT", ja: "ja-JP", ko: "ko-KR", no: "no-NO", pl: "pl-PL", ru: "ru-RU", "sl-SI": "sl",
  sv: "sv-SE", tr: "tr-TR", "ur-PK": "ur", "zh-Hans": "zh-CN", "zh-Hant": "zh-TW", "gu-IN": "gu", "pa-IN": "pa", "or-IN": "or",
};
const EDITABLE = ["PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"];

const config = loadShipConfig(process.cwd());
const only = process.argv[2];
const locales = [config.locale, ...Object.keys(config.localizations).sort()];
const expected = (locale) => ({ ...config.listing, ...config.localizations[locale] });
const problems = [];
const norm = (text) => (text ?? "").trim().replace(/\r\n/g, "\n");
function compare(where, field, want, have) {
  if (norm(want) !== norm(have)) {
    const show = (t) => JSON.stringify(norm(t).slice(0, 60)) + (norm(t).length > 60 ? "…" : "");
    problems.push(`${where} ${field}: store ${show(have)}, repo ${show(want)}`);
  }
}

async function appStore() {
  const { apiKey, apiIssuer } = loadAscConfig();
  const key = fs.readFileSync(apiKeyPath(apiKey), "utf8");
  const token = () => {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const unsigned = `${b64({ alg: "ES256", kid: apiKey, typ: "JWT" })}.${b64({ iss: apiIssuer, iat: now, exp: now + 600, aud: "appstoreconnect-v1" })}`;
    return `${unsigned}.${crypto.sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
  };
  const all = async (route) => {
    let data = [];
    for (let url = `https://api.appstoreconnect.apple.com${route}`; url; ) {
      const response = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
      const json = await response.json();
      if (!response.ok) throw new Error(`GET ${route} (${response.status}): ${json.errors?.map((e) => e.detail).join("; ")}`);
      data = data.concat(json.data);
      url = json.links?.next;
    }
    return data;
  };

  const [app] = await all(`/v1/apps?filter[bundleId]=${encodeURIComponent(config.bundleId)}`);
  const infos = await all(`/v1/apps/${app.id}/appInfos`);
  const info = infos.find((i) => EDITABLE.includes(i.attributes.appStoreState ?? i.attributes.state)) ?? infos[0];
  const versions = await all(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20`);
  const version = versions.find((v) => EDITABLE.includes(v.attributes.appStoreState)) ?? versions[0];
  const states = versions.map((v) => `${v.attributes.versionString} ${v.attributes.appStoreState}`).join(", ");
  console.log(`App Store: versions ${states}; reading ${version.attributes.versionString}`);
  if (version.attributes.versionString !== config.version) {
    problems.push(`App Store: the version read is ${version.attributes.versionString}, the repo is ${config.version}`);
  }
  const infoLocs = await all(`/v1/appInfos/${info.id}/appInfoLocalizations?limit=200`);
  const versionLocs = await all(`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations?limit=200`);
  const notes = loadReleaseNotes(config, "ios") ?? {};

  for (const locale of locales) {
    const want = expected(locale);
    const where = `ios ${locale}`;
    const infoLoc = infoLocs.find((l) => l.attributes.locale === locale)?.attributes;
    const versionLoc = versionLocs.find((l) => l.attributes.locale === locale);
    if (!infoLoc || !versionLoc) {
      problems.push(`${where}: no ${infoLoc ? "version" : "app info"} localization`);
      continue;
    }
    const v = versionLoc.attributes;
    compare(where, "name", want.name, infoLoc.name);
    compare(where, "subtitle", want.subtitle, infoLoc.subtitle);
    compare(where, "privacyUrl", config.listing.privacyUrl, infoLoc.privacyPolicyUrl);
    compare(where, "description", want.description, v.description);
    compare(where, "keywords", want.keywords, v.keywords);
    compare(where, "promotionalText", want.promotionalText, v.promotionalText);
    compare(where, "supportUrl", config.listing.supportUrl, v.supportUrl);
    compare(where, "marketingUrl", config.listing.marketingUrl, v.marketingUrl);
    // An app's first App Store version has no What's New
    if (versions.length > 1) compare(where, "whatsNew", notes[locale], v.whatsNew);
    const shotSets = await all(`/v1/appStoreVersionLocalizations/${versionLoc.id}/appScreenshotSets?limit=50`);
    const previewSets = await all(`/v1/appStoreVersionLocalizations/${versionLoc.id}/appPreviewSets?limit=50`);
    const count = async (sets, items) =>
      (await Promise.all(sets.map(async (s) => `${s.attributes.screenshotDisplayType ?? s.attributes.previewType}:${(await all(`/v1/${items}/${s.id}/${items === "appScreenshotSets" ? "appScreenshots" : "appPreviews"}`)).length}`))).join(" ");
    console.log(`  ${locale}: shots ${(await count(shotSets, "appScreenshotSets")) || "none"}; previews ${(await count(previewSets, "appPreviewSets")) || "none"}`);
  }
}

async function googlePlay() {
  const eas = JSON.parse(fs.readFileSync(path.join(process.cwd(), "eas.json"), "utf8"));
  const account = JSON.parse(fs.readFileSync(path.resolve(eas.submit.production.android.serviceAccountKeyPath), "utf8"));
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: account.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: account.token_uri, iat: now, exp: now + 3600 })}`;
  const assertion = `${unsigned}.${crypto.sign("sha256", Buffer.from(unsigned), account.private_key).toString("base64url")}`;
  const { access_token } = await (
    await fetch(account.token_uri, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }) })
  ).json();
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${config.androidPackage}/edits`;
  const call = async (method, url) => {
    const response = await fetch(url, { method, headers: { Authorization: `Bearer ${access_token}` } });
    const json = response.status === 204 ? {} : await response.json();
    if (!response.ok) throw new Error(`Play ${method} ${url.replace(base, "")} (${response.status}): ${json.error?.message}`);
    return json;
  };
  const edit = await call("POST", base);
  try {
    const { listings = [] } = await call("GET", `${base}/${edit.id}/listings`);
    const { tracks = [] } = await call("GET", `${base}/${edit.id}/tracks`);
    const notes = loadReleaseNotes(config, "android") ?? {};
    const playNotes = (text) => {
      const lines = text.split("\n");
      while (lines.length > 1 && lines.join("\n").length > 500) lines.pop();
      return lines.join("\n").slice(0, 500);
    };
    const releases = tracks.flatMap((t) => (t.releases ?? []).map((r) => ({ ...r, track: t.track })));
    console.log(`Google Play: ${listings.length} listings; releases ${releases.map((r) => `${r.track} ${r.name} ${r.status}`).join(", ")}`);
    const ours = releases.filter((r) => r.name?.includes(config.version));
    if (!ours.length) problems.push(`android: no track has a ${config.version} release yet, so its release notes cannot be set`);
    for (const locale of locales) {
      const language = PLAY_LOCALES[locale] ?? locale;
      const want = expected(locale);
      const where = `android ${locale} (${language})`;
      const have = listings.find((l) => l.language === language);
      if (!have) {
        if (language === "or") console.log(`  ${where}: Play does not support this language`);
        else problems.push(`${where}: no listing`);
        continue;
      }
      compare(where, "title", want.name, have.title);
      compare(where, "shortDescription", want.playShortDescription, have.shortDescription);
      compare(where, "fullDescription", want.description, have.fullDescription);
      for (const release of ours) {
        const text = release.releaseNotes?.find((n) => n.language === language)?.text;
        compare(`${where} ${release.track}`, "releaseNotes", notes[locale] && playNotes(notes[locale]), text);
      }
    }
    const extra = listings.map((l) => l.language).filter((l) => !locales.some((x) => (PLAY_LOCALES[x] ?? x) === l));
    if (extra.length) console.log(`  Play listings with no repo locale: ${extra.join(" ")}`);
  } finally {
    await call("DELETE", `${base}/${edit.id}`);
  }
}

if (only !== "android") await appStore();
if (only !== "ios") await googlePlay();
for (const line of problems) console.log(`✗ ${line}`);
console.log(problems.length ? `${problems.length} mismatches` : "✓ both stores match the repo");
process.exit(problems.length ? 1 : 0);
