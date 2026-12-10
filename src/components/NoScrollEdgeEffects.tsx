import { requireNativeView } from "expo";
import { Platform, View, type ViewProps } from "react-native";

/**
 * Wraps one scroll view and turns off the scroll-edge effects iOS 26+ draws where it passes under a bar
 * (`modules/scroll-edge-effects`). For a scroll view drawn over another one, such as Paychecks' month chart
 * over the list (#375); the screen's own list keeps its effect. A plain view elsewhere.
 */
export const NoScrollEdgeEffects =
  Platform.OS === "ios"
    ? requireNativeView<ViewProps>("ScrollEdgeEffects")
    : View;
