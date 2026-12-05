import type { ImageSourcePropType } from "react-native";
import type { TranslationKey } from "@/localization/i18n";

export interface MoreApp {
  /** The home-screen name; the same in every language */
  name: string;
  description: TranslationKey;
  icon: ImageSourcePropType;
  /** App Store Connect app id, once the app has one */
  appStoreId?: string;
  playPackage: string;
  /** On sale to everyone (not TestFlight, review or a closed test); check `runner store <app>` before flipping */
  onSale: { ios: boolean; android: boolean };
}

/**
 * John's other apps, listed at the bottom of Settings. Checked with `runner store` on 2026-12-04: only
 * Plate Weight is on sale on the App Store, and none is in production on Google Play.
 */
export const MORE_APPS: MoreApp[] = [
  {
    name: "Plate Weight",
    description: "moreApps.plateWeight",
    icon: require("../../assets/images/more-apps/plate-weight.png"),
    appStoreId: "6826888701",
    playPackage: "com.johnhaup.plateweight",
    onSale: { ios: true, android: false },
  },
  {
    name: "Apron",
    description: "moreApps.apron",
    icon: require("../../assets/images/more-apps/apron.png"),
    playPackage: "com.johnhaup.apron",
    onSale: { ios: false, android: false },
  },
  {
    name: "Knit Wit",
    description: "moreApps.knitWit",
    icon: require("../../assets/images/more-apps/knit-wit.png"),
    playPackage: "com.johnhaup.knitwit",
    onSale: { ios: false, android: false },
  },
  {
    name: "Gym Notebook",
    description: "moreApps.gymNotebook",
    icon: require("../../assets/images/more-apps/gym-notebook.png"),
    appStoreId: "6833294415",
    playPackage: "com.johnhaup.gymnotebook",
    onSale: { ios: false, android: false },
  },
];
