// Pushes the Google Play listing (title, short and full description in every listing locale, contact details)
// with expo-local-ship's pushPlayMetadata.
//
//   bun store:play-listing
//
// pushPlayMetadata fills Play's 80-character short description from the App Store subtitle (30 characters).
// Play's short line is the one shown in search, so each listing has its own `playShortDescription`
// (ship.config.json for en-US, ship/listing/<locale>.json for the rest) and this script hands it over as the
// subtitle. Every locale must have one, at most 80 characters. Needs the service account key at eas.json's
// submit.production.android.serviceAccountKeyPath (credentials/, gitignored).
import { loadShipConfig } from "@johnhaup/expo-local-ship/src/store/config";
import { pushPlayMetadata } from "@johnhaup/expo-local-ship/src/store/googlePlay";

const PLAY_SHORT_MAX = 80;

const config = loadShipConfig(process.cwd());
const shortLine = (locale, text) => {
  if (!text) throw new Error(`${locale}: no playShortDescription`);
  if ([...text].length > PLAY_SHORT_MAX) throw new Error(`${locale}: playShortDescription is ${[...text].length} characters; Play allows ${PLAY_SHORT_MAX}`);
  return text;
};

await pushPlayMetadata({
  ...config,
  listing: { ...config.listing, subtitle: shortLine(config.locale, config.listing.playShortDescription) },
  localizations: Object.fromEntries(
    Object.entries(config.localizations).map(([locale, localized]) => [
      locale,
      { ...localized, subtitle: shortLine(locale, localized.playShortDescription) },
    ])
  ),
});
