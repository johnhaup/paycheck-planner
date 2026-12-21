import { useMemo, type ComponentProps } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useCountUp } from "@/hooks/useCountUp";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { useColors } from "@/hooks/useColors";
import { useAccessibilityTextSize } from "@/hooks/useAccessibilityTextSize";
import { AppText, appTextStyle, VARIANT_COLORS } from "@/components/AppText";
import { AppCountingText } from "@/components/AppCountingText";

interface Props extends Omit<ComponentProps<typeof AppText>, "children" | "style"> {
  amounts: readonly number[];
  template: (formatted: readonly string[]) => string;
  whole?: boolean;
  alignEnd?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AppCountUpText({ amounts, template, whole, alignEnd, style, ...textProps }: Props) {
  const money = useMoneyFormat();
  const colors = useColors();
  const large = useAccessibilityTextSize();
  const count = useCountUp(amounts, large && !!textProps.adjustsFontSizeToFit);
  const { variant = "body", color } = textProps;
  const format = whole ? money.whole : money.format;
  const finalText = template(amounts.map(format));
  const initialText = count.shown === amounts ? finalText : template(count.shown.map(format));
  const boxStyle = useMemo(() => [style, count.style], [style, count.style]);
  const inputStyle = useMemo(() => appTextStyle(variant, colors[color ?? VARIANT_COLORS[variant]]),
    [variant, colors, color]);
  // Let the translation order the slots on JS. Only literals and indices cross to the UI.
  const segments = useMemo(() => {
    const tokens = Array.from({ length: amounts.length }, (_, i) => String.fromCharCode(0xe000 + i));
    return template(tokens).split(/([\ue000-\uf8ff])/).map((s, i) => i % 2 ? s.charCodeAt(0) - 0xe000 : s);
  }, [template, amounts.length]);

  return (
    <Animated.View style={boxStyle}>
      {/* Reserve the wider endpoint so the card label cannot wrap as digits change. */}
      {count.counting && alignEnd ? (
        <AppText {...textProps} style={styles.measure} accessible={false} importantForAccessibility="no">
          {initialText.length > finalText.length ? initialText : finalText}
        </AppText>
      ) : null}
      {count.counting ? (
        <AppCountingText
          count={count}
          pattern={whole ? money.wholePattern : money.pattern}
          segments={segments}
          alignEnd={alignEnd}
          initialText={initialText}
          finalText={finalText}
          numberOfLines={textProps.numberOfLines}
          maxFontSizeMultiplier={textProps.maxFontSizeMultiplier}
          style={inputStyle}
        />
      ) : (
        <AppText {...textProps} style={styles.digits} accessibilityLabel={finalText}>
          {initialText}
        </AppText>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  measure: { opacity: 0, fontVariant: ["tabular-nums"] },
  digits: { fontVariant: ["tabular-nums"] },
});
