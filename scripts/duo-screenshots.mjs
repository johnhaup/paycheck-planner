/**
 * App Store screenshots for the iPhone Duo (`bun store:screenshots:duo [capture|frame] [locale…]`), kept in
 * ship/screenshots/duo. With no locales, all 50 listing locales; each is shot with the app in its language
 * (-AppleLanguages, -AppleLocale and the flow texts of scripts/store-strings.mjs) into <screen>/raw-locales/<locale>
 * (en-US into <screen>/raw) and framed with its own captions. `bun store:asc-media duo` uploads them. expo-local-ship cannot take these itself: `simctl` cannot fold and Maestro
 * only drives the Duo's cover screen. So the cover set is ship/screenshots.yaml run by Maestro on the
 * folded Duo, and the inner set is the same seven scenes driven by duoctl (github.com/skarol/duoctl,
 * v0.2.1; on PATH or in $DUOCTL), which folds, taps and shoots. Framing is expo-local-ship's, at the
 * two Duo sizes, with the captions of the iPhone set.
 *
 * Capture needs a build with EXPO_PUBLIC_STORE_DEMO=1 on the simulator named in $DUO_SIMULATOR
 * (a name or UDID, default "Paycheck Planner Duo"): a Release build, or a dev build with $METRO_URL pointing at a
 * Metro started with that flag (see the header of ship/screenshots.yaml).
 */
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { loadShipConfig, requireScreenshots } from "@johnhaup/expo-local-ship/src/store/config";
import { frameScreenshots } from "@johnhaup/expo-local-ship/src/store/frame";
import { appLanguage, appleLanguage, maestroEnvArgs, storeStrings } from "./store-strings.mjs";

const SIMULATOR = process.env.DUO_SIMULATOR ?? "Paycheck Planner Duo";
const DUOCTL = process.env.DUOCTL ?? "duoctl";
const METRO_URL = process.env.METRO_URL;
/** What opens a dev build straight on Metro; a Release build ignores them */
const DEV_ARGS = METRO_URL
  ? ["--initialUrl", METRO_URL, "-EXDevMenuShowsAtLaunch", "NO", "-EXDevMenuShowFloatingActionButton", "NO", "-EXDevMenuIsOnboardingFinished", "YES"]
  : [];
/** The portrait pixel size App Store Connect takes for each screen (display type APP_IPHONE_DUO) */
const SCREENS = { folded: [1398, 2034], unfolded: [2007, 2853] };
/**
 * The amount sheet's number pad on the inner screen upright, in points. The keys are not in the
 * accessibility tree, and duoctl cannot type. It is the system keyboard: not mirrored right to left,
 * but its decimal key moves with the language (Arabic's bottom row is ١٢٣ . 0 ⌫), so the scene types
 * a whole amount.
 */
const PAD = { 5: [333, 728], 8: [333, 787], delete: [548, 853] };

const config = loadShipConfig(process.cwd());
const screenshots = requireScreenshots(config);
const dir = (screen, ...rest) => path.join(screenshots.dir, "duo", screen, ...rest);
/** en-US is committed; the other locales' raw sets are build artifacts (gitignored) */
const rawDir = (screen, locale) => (locale === config.locale ? dir(screen, "raw") : dir(screen, "raw-locales", locale));
const RTL = new Set(["ar", "he", "ur"]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sh = (command, args) => execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

async function capture(locales) {
  const { devices } = JSON.parse(sh("xcrun", ["simctl", "list", "devices", "available", "-j"]));
  const matches = Object.values(devices).flat().filter((d) => d.name === SIMULATOR || d.udid === SIMULATOR);
  if (!matches.length) throw new Error(`No simulator named "${SIMULATOR}" (an iPhone Duo on iOS 27.1 or later)`);
  // Runner jobs on one Mac can each have a Duo of the same name
  if (matches.length > 1) throw new Error(`${matches.length} simulators are named "${SIMULATOR}"; set DUO_SIMULATOR to a UDID`);
  const udid = matches[0].udid;
  const simctl = (...args) => sh("xcrun", ["simctl", ...args]);
  const duoctl = (...args) => sh(DUOCTL, ["-d", udid, ...args]);
  /** The inner screen's width upright: right-to-left languages mirror the list column */
  const WIDTH = 669;
  let rtl = false;
  const x = (value) => String(rtl ? WIDTH - value : value);

  // The accessibility service is slow to answer after a fold or a launch
  const elements = async () => {
    for (let attempt = 0; ; attempt++) {
      try {
        return JSON.parse(duoctl("elements"));
      } catch (error) {
        if (attempt === 4) throw error;
        await sleep(2000);
      }
    }
  };
  const find = async (label, type, index = 0) => {
    const [, height] = JSON.parse(duoctl("state")).sizePoints;
    return (await elements()).filter((e) => {
      const middle = e.frame.y + e.frame.height / 2;
      // A row under the navigation bar or the pinned month strip cannot be tapped
      return label.test(e.label ?? "") && (!type || e.type === type) && middle > (type ? 0 : 140) && middle < height;
    })[index];
  };
  /** Taps the element, scrolling the list in the first column up to it first */
  const tap = async (label, type, index) => {
    for (let swipes = 0; swipes < 8; swipes++) {
      const element = await find(label, type, index);
      if (element) {
        duoctl("tap", String(element.frame.x + element.frame.width / 2), String(element.frame.y + element.frame.height / 2));
        await sleep(2000);
        return;
      }
      duoctl("swipe", x(200), "480", x(200), "280", "--duration", "0.5");
      await sleep(1500);
    }
    const shot = path.join(os.tmpdir(), `duo-failed-${Date.now()}.png`);
    duoctl("screenshot", shot);
    throw new Error(`Nothing on screen is labelled ${label} (screen: ${shot})`);
  };
  /**
   * Upright the tabs are in iOS's sidebar (HAU-695), behind the button at the top left of the navigation bar.
   * Right to left it trades places with the gear, which leaves it at 511 pt, not at the mirror of 44.
   * The toggle's tap is sometimes dropped (ja, after the paycheck detail opens): tap it again rather than scroll the list.
   */
  const openTab = async (name) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      duoctl("tap", rtl ? "511" : "44", "48");
      await sleep(2000);
      if (await find(name, "GenericElement")) return tap(name, "GenericElement");
    }
    throw new Error(`The sidebar did not show ${name}`);
  };
  const press = async (key) => {
    duoctl("tap", ...PAD[key].map(String));
    // Taps that follow each other at once are dropped
    await sleep(600);
  };
  const rotate = async (orientation) => {
    // Now and then a rotation does not take the first time it is asked for
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        duoctl("rotate", orientation);
        break;
      } catch {
        await sleep(1000);
      }
    }
    // The screen redraws for its new size after the display has switched
    await sleep(2500);
  };
  const openLink = async (url) => {
    simctl("openurl", udid, url);
    await sleep(4000);
    // iOS asks before a link opens the app
    if (await find(/^Open$/, "Button")) await tap(/^Open$/, "Button");
    await sleep(3000);
  };
  const save = (file) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    duoctl("screenshot", file);
    console.log(`  → ${path.relative(process.cwd(), file)}`);
  };
  /** The inner screen upright (the store size), then on its side (en-US only: the side set is not uploaded) */
  const shoot = async (locale, scene) => {
    save(path.join(rawDir("unfolded", locale), `${scene}.png`));
    if (locale !== config.locale) return;
    await rotate("landscape");
    save(dir("unfolded", "landscape", `${scene}.png`));
    await rotate("portrait");
  };

  /** The cover screen is an iPhone to Maestro: the iPhone set's own flow, at the cover's size */
  const captureFolded = async (locale, apple, strings) => {
    try {
      duoctl("close");
    } catch {
      // Now and then the cover never takes over again (hinge at 0°, inner screen still active) until a reboot (#337)
      console.log(`  ↻ ${locale}: the cover screen did not come back; rebooting the Duo`);
      simctl("shutdown", udid);
      simctl("boot", udid);
      simctl("bootstatus", udid, "-b");
      simctl("status_bar", udid, "override", "--time", "9:41");
      await sleep(5000);
      duoctl("close");
    }
    await rotate("portrait");
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "duo-folded-"));
    try {
      execFileSync(
        "maestro",
        [
          "--udid", udid, "test",
          "-e", `METRO_URL=${METRO_URL ?? ""}`,
          "-e", `APPLE_LANGUAGES=${apple.languages}`,
          "-e", `APPLE_LOCALE=${apple.locale}`,
          "-e", `AMOUNT_TEXT=${apple.amount(84.99)}`,
          ...maestroEnvArgs(strings),
          screenshots.flow, "--test-output-dir", out,
        ],
        { stdio: "inherit" }
      );
      const shots = fs.globSync(path.join(out, "**", "takeScreenshot", "*.png"));
      if (!shots.length) throw new Error("Maestro took no screenshots");
      fs.rmSync(rawDir("folded", locale), { recursive: true, force: true });
      for (const shot of shots) {
        const file = path.join(rawDir("folded", locale), path.basename(shot));
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.copyFileSync(shot, file);
        console.log(`  → ${path.relative(process.cwd(), file)}`);
      }
    } finally {
      fs.rmSync(out, { recursive: true, force: true });
    }
  };

  /** The scenes of ship/screenshots.yaml on the inner screen, where a paycheck opens beside the list */
  const captureUnfolded = async (locale, apple, strings) => {
    // The flow texts are whole-text regexes (scripts/store-strings.mjs)
    const text = (key) => new RegExp(`^${strings[key]}$`);
    rtl = RTL.has(appLanguage(locale).split("-")[0]);
    fs.rmSync(rawDir("unfolded", locale), { recursive: true, force: true });
    const launch = async () => {
      simctl("terminate", udid, config.bundleId);
      simctl("launch", udid, config.bundleId, ...DEV_ARGS, "-AppleLanguages", apple.languages, "-AppleLocale", apple.locale);
      await sleep(8000);
      duoctl("open");
      await rotate("portrait");
    };
    await launch();
    // The sample budget again: the cover run left a paycheck short
    await openLink("paycheck-planner://demo");
    await shoot(locale, "paychecks");

    await tap(text("T_CHANGE_INTERNET"));
    for (const key of ["delete", "delete", "delete", "delete", "delete", "8", "5"]) await press(key);
    await shoot(locale, "amount");
    await tap(text("T_SAVE"));
    // A refused amount keeps the sheet open, and the next taps would land on its number pad (ar-SA in #346)
    if (await find(text("T_SAVE"))) throw new Error("Save did not close the amount sheet");

    // The card reads "<month>, <day>, Mesa Health, …"
    await tap(/^[^,]+, [^,]+, Mesa Health, /);
    await shoot(locale, "detail");

    await openTab(text("T_TAB_EXPENSES"));
    await shoot(locale, "goals");
    // The inner screen shows the whole list from its top: scrolling would cut the summary and filter under the bar
    await shoot(locale, "expenses");

    await openTab(text("T_TAB_INCOME"));
    await tap(new RegExp(`Mesa Health.*${strings.T_PER_CHECK}`));
    await shoot(locale, "income");
    await tap(text("T_CLOSE"), "Button");

    // In ar-SA the accessibility tree comes back empty for good when this link opens from the Income tab (#337)
    await launch();
    await openLink("paycheck-planner://demo?short=1");
    await tap(text("T_SHORT"));
    await tap(text("T_MOVE_BILL"));
    await tap(new RegExp(`^${strings.T_CAR_REPAIR} · `));
    // The Brightline paycheck after the next one
    await tap(/ · Brightline Co\.$/, undefined, 1);
    await shoot(locale, "move");
  };

  simctl("bootstatus", udid, "-b");
  simctl("status_bar", udid, "override", "--time", "9:41");
  const failed = [];
  try {
    for (const locale of locales) {
      try {
        const apple = appleLanguage(locale);
        const strings = storeStrings(appLanguage(locale));
        await captureFolded(locale, apple, strings);
        await captureUnfolded(locale, apple, strings);
        console.log(`  ✓ ${locale}: captured (${apple.languages} ${apple.locale})`);
      } catch (error) {
        console.error(`  ✗ ${locale}: ${error.message.split("\n")[0]}`);
        failed.push(locale);
      }
    }
    duoctl("close");
  } finally {
    simctl("status_bar", udid, "clear");
  }
  return failed;
}

/** A plain dark outline around a screen of this size. The framer's own has a camera in the top middle, which is the fold of the open Duo. */
function drawBezel([w, h], tmp) {
  const edge = Math.round(w * 0.035);
  const radius = Math.round(w * 0.11);
  const [width, height] = [w + 2 * edge, h + 2 * edge];
  const svg = path.join(tmp, `bezel-${w}.svg`);
  const png = path.join(tmp, `bezel-${w}.png`);
  fs.writeFileSync(
    svg,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs><mask id="screen"><rect width="${width}" height="${height}" fill="#fff"/><rect x="${edge}" y="${edge}" width="${w}" height="${h}" rx="${radius - edge}" fill="#000"/></mask></defs>
  <rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="${radius}" fill="#141518" stroke="#3b3e44" stroke-width="4" mask="url(#screen)"/>
</svg>`
  );
  sh("rsvg-convert", [svg, "-o", png]);
  return png;
}

/** Frames each locale's own raw set with its captions: expo-local-ship frames one raw dir, so each gets a scratch dir */
async function frame(locales) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "duo-bezel-"));
  const failed = [];
  try {
    for (const [screen, size] of Object.entries(SCREENS)) {
      const bezel = drawBezel(size, tmp);
      for (const locale of locales) {
        const raw = rawDir(screen, locale);
        if (!fs.existsSync(raw)) {
          console.error(`  ✗ ${locale}: no ${path.relative(process.cwd(), raw)}; capture ${locale} first`);
          failed.push(locale);
          continue;
        }
        const scratch = fs.mkdtempSync(path.join(tmp, "frame-"));
        fs.symlinkSync(raw, path.join(scratch, "raw"));
        // Only the scenes capture() shoots here; the iPhone set has more
        const shots = screenshots.shots.filter((shot) => fs.existsSync(path.join(raw, `${shot.raw}.png`)));
        // The framer's poster is laid out for a tall phone and runs off these pages
        const duo = { ...screenshots, shots, dir: scratch, size: [...size], bezel, poster: undefined };
        await frameScreenshots(config, duo, { only: [locale] });
        const out = dir(screen, "framed", locale);
        fs.rmSync(out, { recursive: true, force: true });
        fs.cpSync(path.join(scratch, "framed", locale), out, { recursive: true });
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return failed;
}

const args = process.argv.slice(2);
const step = ["capture", "frame"].includes(args[0]) ? args.shift() : undefined;
const locales = args.length ? args : [config.locale, ...Object.keys(config.localizations).sort()];
const failed = new Set(step === "frame" ? [] : await capture(locales));
if (step !== "capture") for (const locale of await frame(locales.filter((l) => !failed.has(l)))) failed.add(locale);
if (failed.size) {
  console.error(`Failed: ${[...failed].join(" ")}`);
  process.exit(1);
}
