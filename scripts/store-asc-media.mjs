/**
 * Uploads App Store screenshots and App Previews one listing locale at a time (`bun store:asc-media
 * shots|duo|previews [locale…]`), replacing that locale's set on the App Store version that can still be edited
 * (`expo-local-ship screenshots upload` syncs every locale at once and has no previews).
 *
 *   shots     ship/screenshots/framed/<locale> as the 6.9" set (APP_IPHONE_67) and ship/screenshots/framed-6.5/<locale>
 *             as the 6.5" set (APP_IPHONE_65). Make them with `bun store:screenshots:locales`, then
 *             `bun store:screenshots:sizes`.
 *   duo       the iPhone Duo set (APP_IPHONE_DUO): the first five of ship/screenshots/duo/folded/framed/<locale>, then
 *             the first five of duo/unfolded/framed/<locale> (a set holds ten). Make them with `bun store:screenshots:duo`.
 *   previews  ship/previews/<name>.mp4 for en-US, ship/previews/<locale>/<name>.mp4 for the rest (`bun store:previews`),
 *             as the 6.9" preview set. Locales with no preview files are skipped.
 *
 * With no locales, every listing locale. A version waiting for review refuses media changes ("Can't Delete Screenshot
 * After Submit for review"); run this once the next version is open in App Store Connect.
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { loadShipConfig } from "@johnhaup/expo-local-ship/src/store/config";
import { apiKeyPath } from "@johnhaup/expo-local-ship/src/store/appstore";
import { loadAscConfig } from "@johnhaup/expo-local-ship/src/submit";

const EDITABLE = ["PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"];
const PREVIEWS = ["paychecks.mp4", "bills.mp4"];

const config = loadShipConfig(process.cwd());
const [mode, ...args] = process.argv.slice(2);
if (!["shots", "duo", "previews"].includes(mode)) throw new Error("Usage: bun store:asc-media shots|duo|previews [locale…]");
/** Scenes per Duo screen: App Store Connect takes ten screenshots per set, and the Duo's two screens share one */
const DUO_SCENES = 5;
const locales = args.length ? args : [config.locale, ...Object.keys(config.localizations).sort()];

function token() {
  const { apiKey, apiIssuer } = loadAscConfig();
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "ES256", kid: apiKey, typ: "JWT" })}.${b64({ iss: apiIssuer, iat: now, exp: now + 600, aud: "appstoreconnect-v1" })}`;
  const key = fs.readFileSync(apiKeyPath(apiKey), "utf8");
  return `${unsigned}.${crypto.sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

async function api(method, route, body) {
  const url = route.startsWith("https://") ? route : `https://api.appstoreconnect.apple.com${route}`;
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const json = await response.json();
  if (!response.ok) throw new Error(`${method} ${route} (${response.status}): ${json.errors?.map((e) => e.detail ?? e.title).join("; ")}`);
  return json;
}

async function all(route) {
  let data = [];
  for (let page = route; page; ) {
    const json = await api("GET", page);
    data = data.concat(json.data);
    page = json.links?.next;
  }
  return data;
}

const KINDS = {
  shot: { items: "appScreenshots", set: "appScreenshotSets", relation: "appScreenshotSet", typeAttribute: "screenshotDisplayType" },
  preview: { items: "appPreviews", set: "appPreviewSets", relation: "appPreviewSet", typeAttribute: "previewType" },
};

async function upload(kind, setId, file) {
  const k = KINDS[kind];
  const data = fs.readFileSync(file);
  const attributes = { fileName: path.basename(file), fileSize: data.length, ...(kind === "preview" && { mimeType: "video/mp4" }) };
  const created = await api("POST", `/v1/${k.items}`, {
    data: { type: k.items, attributes, relationships: { [k.relation]: { data: { type: k.set, id: setId } } } },
  });
  for (const op of created.data.attributes.uploadOperations) {
    const response = await fetch(op.url, {
      method: op.method,
      headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])),
      body: data.subarray(op.offset, op.offset + op.length),
    });
    if (!response.ok) throw new Error(`Uploading ${file} failed (${response.status})`);
  }
  await api("PATCH", `/v1/${k.items}/${created.data.id}`, {
    data: {
      type: k.items,
      id: created.data.id,
      attributes: { uploaded: true, sourceFileChecksum: crypto.createHash("md5").update(data).digest("hex") },
    },
  });
}

/** Empties (or creates) this localization's set of one display type, then uploads the files in order */
async function replaceSet(localization, kind, displayType, files) {
  const k = KINDS[kind];
  const sets = await all(`/v1/appStoreVersionLocalizations/${localization}/${k.set}?limit=50`);
  let set = sets.find((s) => s.attributes[k.typeAttribute] === displayType);
  if (set) {
    for (const item of await all(`/v1/${k.set}/${set.id}/${k.items}`)) await api("DELETE", `/v1/${k.items}/${item.id}`);
  } else {
    set = (
      await api("POST", `/v1/${k.set}`, {
        data: {
          type: k.set,
          attributes: { [k.typeAttribute]: displayType },
          relationships: { appStoreVersionLocalization: { data: { type: "appStoreVersionLocalizations", id: localization } } },
        },
      })
    ).data;
  }
  for (const file of files) await upload(kind, set.id, file);
}

const pngs = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort().map((f) => path.join(dir, f));

const apps = await api("GET", `/v1/apps?filter[bundleId]=${encodeURIComponent(config.bundleId)}`);
const versions = await all(`/v1/apps/${apps.data[0].id}/appStoreVersions?filter[platform]=IOS&limit=20`);
const version = versions.find((v) => EDITABLE.includes(v.attributes.appStoreState));
if (!version) {
  const states = versions.map((v) => `${v.attributes.versionString} ${v.attributes.appStoreState}`).join(", ");
  throw new Error(`No App Store version open for edits (${states}); media can change once the next version is created`);
}
console.log(`App Store ${version.attributes.versionString} (${version.attributes.appStoreState})`);
const localizations = await all(`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations?limit=200`);

for (const locale of locales) {
  const localization = localizations.find((l) => l.attributes.locale === locale)?.id;
  if (!localization) throw new Error(`App Store ${version.attributes.versionString} has no ${locale} listing`);
  if (mode === "shots") {
    const big = pngs(path.join(process.cwd(), "ship", "screenshots", "framed", locale));
    const small = pngs(path.join(process.cwd(), "ship", "screenshots", "framed-6.5", locale));
    if (!big.length || big.length !== small.length) throw new Error(`${locale}: ${big.length} 6.9" and ${small.length} 6.5" screenshots`);
    await replaceSet(localization, "shot", "APP_IPHONE_67", big);
    await replaceSet(localization, "shot", "APP_IPHONE_65", small);
    console.log(`  ✓ ${locale}: ${big.length} + ${small.length} screenshots`);
  } else if (mode === "duo") {
    const duo = (screen) => pngs(path.join(process.cwd(), "ship", "screenshots", "duo", screen, "framed", locale)).slice(0, DUO_SCENES);
    const files = [...duo("folded"), ...duo("unfolded")];
    if (files.length !== 2 * DUO_SCENES) throw new Error(`${locale}: ${files.length} Duo screenshots, want ${DUO_SCENES} per screen`);
    await replaceSet(localization, "shot", "APP_IPHONE_DUO", files);
    console.log(`  ✓ ${locale}: ${files.length} Duo screenshots`);
  } else {
    const dir = path.join(process.cwd(), "ship", "previews", locale === config.locale ? "" : locale);
    const files = PREVIEWS.map((name) => path.join(dir, name)).filter((file) => fs.existsSync(file));
    if (!files.length) {
      console.log(`  - ${locale}: no previews`);
      continue;
    }
    await replaceSet(localization, "preview", "IPHONE_67", files);
    console.log(`  ✓ ${locale}: ${files.length} previews`);
  }
}
