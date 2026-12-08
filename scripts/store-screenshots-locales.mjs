/**
 * App Store screenshots with the app itself in each listing's language (`bun store:screenshots:locales
 * [capture|frame] [locale…]`). `capture` runs ship/screenshots.yaml once per listing locale with the app's
 * language and region set by launch argument (-AppleLanguages, -AppleLocale) and the flow's texts in that
 * language (scripts/store-strings.mjs), into ship/screenshots/raw-locales/<locale> (gitignored). en-US also
 * replaces ship/screenshots/raw. `frame` frames each locale's own raw set with its captions into
 * ship/screenshots/framed/<locale>; then `bun store:screenshots:sizes` makes the 6.5" set and
 * `bun store:screenshots upload` sends both. With no command it does both; with no locales, all 50.
 *
 * Needs the store demo data: a build with EXPO_PUBLIC_STORE_DEMO=1 on the simulator, or the dev build with
 * METRO_URL pointing at a Metro started with that flag (see the header of ship/screenshots.yaml).
 *   UDID=<simulator> METRO_URL=http://127.0.0.1:8096 bun store:screenshots:locales
 */
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { loadShipConfig, requireScreenshots } from "@johnhaup/expo-local-ship/src/store/config";
import { frameScreenshots } from "@johnhaup/expo-local-ship/src/store/frame";
import { appLanguage, appleLanguage, maestroEnvArgs, storeStrings } from "./store-strings.mjs";

const config = loadShipConfig(process.cwd());
const screenshots = requireScreenshots(config);
const commands = ["capture", "frame"];
const args = process.argv.slice(2);
const command = commands.includes(args[0]) ? args.shift() : undefined;
const locales = args.length ? args : [config.locale, ...Object.keys(config.localizations).sort()];
const rawRoot = path.join(screenshots.dir, "raw-locales");

function capture(locale) {
  const udid = process.env.UDID;
  if (!udid) throw new Error("Set UDID to the simulator to capture on");
  const apple = appleLanguage(locale);
    const output = fs.mkdtempSync(path.join(os.tmpdir(), "pp-shots-"));
  execFileSync("xcrun", ["simctl", "status_bar", udid, "override", "--time", "9:41", "--dataNetwork", "wifi", "--wifiMode", "active",
    "--wifiBars", "3", "--cellularMode", "active", "--cellularBars", "4", "--batteryState", "charged", "--batteryLevel", "100"]);
  execFileSync("maestro", [
    "--udid", udid, "test",
    "-e", `METRO_URL=${process.env.METRO_URL ?? ""}`,
    "-e", `APPLE_LANGUAGES=${apple.languages}`,
    "-e", `APPLE_LOCALE=${apple.locale}`,
    "-e", `AMOUNT_TEXT=${apple.amount(84.99)}`,
    ...maestroEnvArgs(storeStrings(appLanguage(locale))),
    screenshots.flow, "--test-output-dir", output,
  ], { stdio: "inherit" });
  const shots = execFileSync("find", [output, "-path", "*takeScreenshot*", "-name", "*.png"], { encoding: "utf8" }).trim().split("\n");
  const dest = path.join(rawRoot, locale);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  for (const shot of shots) fs.copyFileSync(shot, path.join(dest, path.basename(shot)));
  if (locale === config.locale) for (const shot of shots) fs.copyFileSync(shot, path.join(screenshots.dir, "raw", path.basename(shot)));
  fs.rmSync(output, { recursive: true, force: true });
  console.log(`  ✓ ${locale}: ${shots.length} shots (${apple.languages} ${apple.locale})`);
}

/** expo-local-ship frames one raw set for every locale, so each locale gets a scratch dir with its own as raw */
async function frame(locale) {
  const raw = path.join(rawRoot, locale);
  if (!fs.existsSync(raw)) throw new Error(`No ${raw}; run capture ${locale} first`);
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pp-frame-"));
  fs.symlinkSync(raw, path.join(scratch, "raw"));
  await frameScreenshots(config, { ...screenshots, dir: scratch }, { only: [locale] });
  const out = path.join(screenshots.dir, "framed", locale);
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(scratch, "framed", locale), out, { recursive: true });
  fs.rmSync(scratch, { recursive: true, force: true });
}

const failed = [];
for (const locale of locales) {
  try {
    if (command !== "frame") capture(locale);
    if (command !== "capture") await frame(locale);
  } catch (error) {
    console.error(`  ✗ ${locale}: ${error.message.split("\n")[0]}`);
    failed.push(locale);
  }
}
if (failed.length) {
  console.error(`Failed: ${failed.join(" ")}`);
  process.exit(1);
}
