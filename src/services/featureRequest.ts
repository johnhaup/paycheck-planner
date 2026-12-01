import { Platform } from "react-native";
import Constants from "expo-constants";
import { postFeatureRequest, type FeatureRequestResult } from "@/utils/featureRequest";

/**
 * The app-requests Worker (johnhaup/paperweight, services/app-requests). Debug builds call
 * `bunx wrangler dev` on this Mac: localhost from the iOS simulator, 10.0.2.2 from the Android emulator.
 */
export const FEATURE_REQUESTS_URL = __DEV__
  ? Platform.OS === "android"
    ? "http://10.0.2.2:8787"
    : "http://localhost:8787"
  : "https://app-requests.johnhaup.workers.dev";

export function sendFeatureRequest(text: string, locale: string): Promise<FeatureRequestResult> {
  return postFeatureRequest(FEATURE_REQUESTS_URL, {
    text,
    platform: Platform.OS === "android" ? "android" : "ios",
    locale,
    appVersion: Constants.expoConfig?.version ?? "unknown",
  });
}
