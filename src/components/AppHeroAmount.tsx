import { useCallback, useMemo, type RefObject } from "react";
import { StyleSheet, View, type HostInstance, type TextLayoutEvent } from "react-native";
import { useColors } from "@/hooks/useColors";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import Animated, { useSharedValue } from "react-native-reanimated";
import { useCountUp } from "@/hooks/useCountUp";
import { MEASUREMENTS } from "@/constants/measurements";
import { useAccessibilityTextSize } from "@/hooks/useAccessibilityTextSize";
import { AppCountingText } from "@/components/AppCountingText";
import { AppText, appTextStyle } from "@/components/AppText";

/** Low enough that the largest accessibility text size (40pt × 3.57) still fits long amounts on one line */
const MIN_FONT_SCALE = 0.25;

export function useHeroAmount(amount: number) {
  const money = useMoneyFormat();
  const large = useAccessibilityTextSize();
  const targets = useMemo(() => [amount], [amount]);
  const count = useCountUp(targets, large || money.pattern.rtl);
  return { amount, money, large, count };
}

/** The element a screen reader reads the amount from: the screen can send its cursor there */
export type HeroAmountRef = RefObject<HostInstance | null>;

interface Props {
  amount: number;
  amountRef?: HeroAmountRef;
}

export function AppHeroAmount({ amount, amountRef }: Props) {
  const hero = useHeroAmount(amount);
  return <AppHeroBalance {...hero} amountRef={amountRef} />;
}

interface BalanceProps extends ReturnType<typeof useHeroAmount> {
  amountRef?: HeroAmountRef;
}

export function AppHeroBalance({ amount, money, large, count, amountRef }: BalanceProps) {
  const colors = useColors();
  const { split, format, pattern } = money;
  // TextInput measures its previous string for one frame. Reserve the current tabular
  // width up front so a minus sign or an extra digit never clips or overlaps the cents.
  const widths = useSharedValue<number[]>([]);
  const measure = useCallback((event: TextLayoutEvent) => {
    widths.set(event.nativeEvent.lines.map((line) => Math.ceil(line.width)));
  }, [widths]);
  const samples = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const n = 10 ** i;
    return [split(n).whole, split(-n).whole];
  }).flat().join("\n"), [split]);
  const shown = count.shown[0];
  const final = split(amount);
  const heroStyle = useMemo(() => appTextStyle("hero", colors.textDefault), [colors]);
  const centsStyle = useMemo(() => ({
    ...appTextStyle("hero", colors.textSecondary), ...styles.cents,
  }), [colors]);
  const { whole, cents } = shown === amount ? final : split(shown);
  const isNegative = shown < 0;

  const wholeStyle = useMemo(
    () => (isNegative ? { color: colors.destructive } : undefined),
    [isNegative, colors]
  );

  return (
    <Animated.View style={count.style}>
      {!large && !pattern.rtl ? (
        <AppText variant="hero" style={styles.samples} onTextLayout={measure}
          accessible={false} importantForAccessibility="no" pointerEvents="none">
          {samples}
        </AppText>
      ) : null}
      {count.counting ? (
        <View ref={amountRef} style={styles.row} accessible accessibilityLabel={format(amount)}>
          <AppCountingText count={count} pattern={pattern} part="whole" initialText={whole} finalText={final.whole}
            widths={widths} style={heroStyle} negativeColor={colors.destructive} numberOfLines={1} />
          {final.cents ? (
            <AppCountingText count={count} pattern={pattern} part="cents" initialText={cents} finalText={final.cents}
              style={centsStyle} numberOfLines={1} />
          ) : null}
        </View>
      ) : (
        <AppText
          ref={amountRef}
          variant="hero"
          style={wholeStyle}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={MIN_FONT_SCALE}
          // VoiceOver and Maestro read the amount it is counting to
          accessibilityLabel={format(amount)}
        >
          {whole}
          <AppText variant="hero" color="textSecondary" style={styles.cents}>
            {cents}
          </AppText>
        </AppText>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  samples: { position: "absolute", opacity: 0, width: 1500 },
  row: { flexDirection: "row", alignItems: "baseline", direction: "ltr", alignSelf: "flex-start" },
  cents: {
    fontSize: MEASUREMENTS.font.heroCents,
    letterSpacing: 0,
  },
});
