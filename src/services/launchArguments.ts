import { Platform, Settings } from "react-native";

function isOn(value: unknown): boolean {
  return value === true || value === 1 || value === "true" || value === "YES" || value === "1";
}

/**
 * A boolean in NSUserDefaults, where iOS puts launch arguments such as `-skipTips` (Maestro
 * `launchApp: arguments: { "-skipTips": true }`; Maestro does not add the dash itself). React Native's
 * Settings reads it. Android has no Settings: always false there.
 */
export function hasLaunchFlag(key: string): boolean {
  return Platform.OS === "ios" && isOn(Settings.get(key));
}
