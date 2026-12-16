import { useMemo } from "react";
import { Platform, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import { useColors } from "@/hooks/useColors";

/**
 * An opaque strip in the screen's background colour, exactly behind the keyboard while it moves.
 * iOS 27's keyboard is translucent, so a green button or chip scrolled under it glowed through
 * the keys (paycheck-planner-395). Place it after the screen's scroll view, in the same parent.
 * Android's keyboard is opaque and resizes the window, so it renders nothing there.
 */
export function KeyboardBackdrop() {
  if (Platform.OS !== "ios") return null;
  return <IOSKeyboardBackdrop />;
}

function IOSKeyboardBackdrop() {
  const colors = useColors();
  const { height } = useReanimatedKeyboardAnimation();
  const animatedStyle = useAnimatedStyle(() => ({ height: Math.abs(height.value) }));
  const style = useMemo(
    () => [styles.backdrop, { backgroundColor: colors.modalBackground }, animatedStyle],
    [colors, animatedStyle]
  );
  return <Animated.View pointerEvents="none" style={style} />;
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
});
