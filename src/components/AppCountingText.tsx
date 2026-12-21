import { useMemo } from "react";
import { I18nManager, StyleSheet, TextInput, type TextStyle } from "react-native";
import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import type { useCountUp } from "@/hooks/useCountUp";
import { formatParts, formatWithPattern, type MoneyPattern } from "@/utils/moneyPattern";

const CountingInput = Animated.createAnimatedComponent(TextInput);

interface Props {
  count: ReturnType<typeof useCountUp>;
  pattern: MoneyPattern;
  segments?: (string | number)[];
  finalText: string;
  initialText: string;
  part?: "whole" | "cents";
  widths?: SharedValue<number[]>;
  negativeColor?: string;
  alignEnd?: boolean;
  style: TextStyle;
  numberOfLines?: number;
  maxFontSizeMultiplier?: number;
}

export function AppCountingText({
  count, pattern, segments, finalText, initialText, part, widths, negativeColor, alignEnd, style, numberOfLines, maxFontSizeMultiplier,
}: Props) {
  const { destination, from, to, progress } = count;
  const animatedProps = useAnimatedProps(() => {
    const p = progress.get();
    const start = from.get();
    const end = to.get();
    // The first evaluation can precede the UI worklet that installs the new target.
    if (p === 1) {
      const text = destination.every((n, i) => n === end[i]) ? finalText : initialText;
      return { text, defaultValue: text };
    }
    const values = end.map((n, i) => start[i] + (n - start[i]) * p);
    const text = part ? formatParts(values[0], pattern)[part]
      : segments?.map((segment) => typeof segment === "string"
        ? segment : formatWithPattern(values[segment], pattern)).join("") ?? finalText;
    return { text, defaultValue: text };
  });
  const colorStyle = useAnimatedStyle(() => {
    if (!negativeColor || !widths) return {};
    const start = from.get()[0];
    const value = start + (to.get()[0] - start) * progress.get();
    const scale = 10 ** pattern.fraction;
    const rounded = Math.round(Math.abs(value) * scale);
    const digits = String(Math.floor(rounded / scale)).length;
    const negative = value < 0 && rounded !== 0;
    const width = widths.get()[2 * (digits - 1) + Number(negative)];
    return { width, color: negative ? negativeColor : style.color };
  });
  const inputStyle = useMemo(
    () => [style, styles.input, alignEnd && styles.end, colorStyle],
    [style, alignEnd, colorStyle]
  );

  return (
    <CountingInput
      animatedProps={animatedProps}
      defaultValue={initialText}
      accessibilityLabel={finalText}
      editable={false}
      pointerEvents="none"
      scrollEnabled={false}
      caretHidden
      underlineColorAndroid="transparent"
      multiline={numberOfLines !== 1}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={inputStyle}
    />
  );
}

const styles = StyleSheet.create({
  end: { ...StyleSheet.absoluteFill, textAlign: I18nManager.isRTL ? "left" : "right" },
  input: {
    padding: 0,
    fontVariant: ["tabular-nums"],
    textAlign: I18nManager.isRTL ? "right" : "left",
  },
});
