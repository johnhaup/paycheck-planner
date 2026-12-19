import { useEffect, useMemo } from "react";
import { ActivityIndicator, Pressable, StyleSheet, ViewStyle, StyleProp } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { dimOnPress } from "@/constants/press";
import { FADE } from "@/constants/motion";

/** `quiet`: no fill and no border, for a choice that steps back (an ask sheet's Cancel) */
type Variant = "primary" | "destructive" | "outline" | "quiet";

interface Props {
  title: string;
  variant?: Variant;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  /** Caps Dynamic Type on the label, for buttons pinned in a fixed footer. */
  maxFontSizeMultiplier?: number;
  /**
   * Shows a spinner in place of the label, in the same frame, and ignores taps (without dimming).
   * The label fades in when it turns false. Leave undefined on a button that never waits.
   */
  loading?: boolean;
  testID?: string;
}

export function AppButton({
  title,
  variant = "primary",
  style,
  disabled,
  maxFontSizeMultiplier,
  loading,
  ...rest
}: Props) {
  const colors = useColors();
  const labelOpacity = useSharedValue(loading ? 0 : 1);
  useEffect(() => {
    labelOpacity.value = withTiming(loading ? 0 : 1, FADE);
  }, [loading, labelOpacity]);
  const labelStyle = useAnimatedStyle(() => ({ opacity: labelOpacity.value }));
  const spinnerStyle = useAnimatedStyle(() => ({ opacity: 1 - labelOpacity.value }));
  const spinner = useMemo(() => [StyleSheet.absoluteFill, styles.spinner, spinnerStyle], [spinnerStyle]);
  const labelColor = variant === "outline" ? "textDefault" : variant === "quiet" ? "textSecondary" : "onPrimary";

  const buttonStyle = useMemo(() => {
    const variantStyle =
      variant === "primary"
        ? { backgroundColor: colors.primary }
        : variant === "destructive"
          ? { backgroundColor: colors.destructive }
          : variant === "quiet"
            ? { backgroundColor: "transparent" }
            : {
              backgroundColor: "transparent",
              borderWidth: 1,
              borderColor: colors.buttonOutline,
            };
    return dimOnPress([styles.base, variantStyle, disabled ? styles.disabled : undefined, style]);
  }, [variant, style, disabled, colors]);

  return (
    <Pressable style={buttonStyle} accessibilityRole="button" disabled={disabled || loading} {...rest}>
      <Animated.View style={labelStyle}>
        <AppText variant="bodyStrong" color={labelColor} maxFontSizeMultiplier={maxFontSizeMultiplier} center>
          {title}
        </AppText>
      </Animated.View>
      {loading !== undefined ? (
        // Once the label is back the stopped spinner is left out of the button's label ("…, Progress halted")
        <Animated.View
          style={spinner}
          pointerEvents="none"
          accessibilityElementsHidden={!loading}
          importantForAccessibility={loading ? "auto" : "no-hide-descendants"}
        >
          <ActivityIndicator color={colors[labelColor]} animating={loading} hidesWhenStopped={false} />
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: MEASUREMENTS.spacing.base,
    paddingHorizontal: MEASUREMENTS.spacing.lg,
    borderRadius: MEASUREMENTS.radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.4,
  },
  spinner: {
    alignItems: "center",
    justifyContent: "center",
  },
});
