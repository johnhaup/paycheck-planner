const fs = require("fs");
const path = require("path");
const { withDangerousMod, withMainApplication } = require("expo/config-plugins");

const SOURCES = ["FittedTextView.java", "FittedTextPackage.kt"];

/**
 * Android: replaces React Native's text view manager with one whose `adjustsFontSizeToFit` draws text at the size
 * it measured (paycheck-planner#225; see plugins/fittedText/FittedTextView.java). React Native is prebuilt, so
 * the fix is a subclass registered ahead of MainReactPackage rather than a patch to its source.
 */
module.exports = function withFittedText(config) {
  const pkg = config.android?.package;
  if (!pkg) throw new Error("withFittedText: android.package is not set");

  config = withDangerousMod(config, [
    "android",
    (modConfig) => {
      const dir = path.join(modConfig.modRequest.platformProjectRoot, "app/src/main/java", ...pkg.split("."));
      fs.mkdirSync(dir, { recursive: true });
      for (const name of SOURCES) {
        const source = fs.readFileSync(path.join(__dirname, "fittedText", name), "utf8");
        fs.writeFileSync(path.join(dir, name), source.replace("__PACKAGE__", pkg));
      }
      return modConfig;
    },
  ]);

  return withMainApplication(config, (modConfig) => {
    const contents = modConfig.modResults.contents;
    if (!contents.includes("FittedTextPackage()")) {
      const anchor = "PackageList(this).packages.apply {";
      if (!contents.includes(anchor)) throw new Error("withFittedText: MainApplication has no PackageList block");
      modConfig.modResults.contents = contents.replace(anchor, `${anchor}\n          add(0, FittedTextPackage())`);
    }
    return modConfig;
  });
};
