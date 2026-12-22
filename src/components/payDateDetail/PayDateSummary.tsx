import { useCallback, useMemo, type ReactNode } from "react";
import { Pressable, View, StyleSheet, useWindowDimensions } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAccessibilityTextSize } from "@/hooks/useAccessibilityTextSize";
import { useColors } from "@/hooks/useColors";
import { MEASUREMENTS } from "@/constants/measurements";
import { dimOnPress } from "@/constants/press";
import { useT } from "@/hooks/useLocale";
import { AppText } from "@/components/AppText";
import Animated from "react-native-reanimated";
import { FADE_ENTERING } from "@/constants/motion";
import { settledShortfall } from "@/utils/settledShortfall";
import { AppWordWrapText } from "@/components/AppWordWrapText";
import { AppDateTile } from "@/components/AppDateTile";
import { AppHeroBalance, useHeroAmount } from "@/components/AppHeroAmount";
import { AppCountUpText } from "@/components/AppCountUpText";
import { parseLocalDate } from "@/utils/payDates";
import { formatLongDate } from "@/utils/dates";

interface Props {
  sourceName: string;
  payDate: string;
  payAmount: number;
  totalAssigned: number;
  remaining: number;
  /** Whether at least one unpaid bill could be moved off this paycheck */
  canMoveBill: boolean;
  onEditPayAmount: () => void;
  onMoveBill: () => void;
  /** A control at the end of the first row, for where the screen has no navigation bar of its own */
  action?: ReactNode;
}

export function PayDateSummary({
  sourceName,
  payDate,
  payAmount,
  totalAssigned,
  remaining,
  canMoveBill,
  onEditPayAmount,
  onMoveBill,
  action,
}: Props) {
  const colors = useColors();
  const t = useT();
  const stacked = useAccessibilityTextSize();
  const { fontScale } = useWindowDimensions();
  const hero = useHeroAmount(remaining);
  const shortfall = settledShortfall(remaining, hero.count.shown[0], hero.count.counting);
  const date = parseLocalDate(payDate);

  const metaAmounts = useMemo(() => [payAmount, totalAssigned], [payAmount, totalAssigned]);
  const templateMeta = useCallback(
    ([pay, assigned]: readonly string[]) =>
      t("payDate.summaryMeta", { pay, assigned }),
    [t]
  );
  const metaStyle = useMemo(() => dimOnPress(stacked ? [styles.meta, styles.metaStacked] : styles.meta), [stacked]);
  const shortRowStyle = useMemo(
    () => dimOnPress(stacked ? styles.shortRowStacked : styles.shortRow),
    [stacked]
  );

  return (
    <View>
      <View style={stacked ? styles.sourceStacked : styles.source}>
        <AppDateTile date={date} />
        <View style={stacked ? styles.sourceTextStacked : styles.sourceText}>
          {stacked ? (
            <AppWordWrapText variant="rowTitle">{sourceName}</AppWordWrapText>
          ) : (
            <AppText variant="rowTitle">{sourceName}</AppText>
          )}
          <AppText variant="meta">{formatLongDate(date)}</AppText>
        </View>
        {action}
      </View>
      <AppText variant="meta" style={styles.heroLabel}>{t("payDate.leftAfterBills")}</AppText>
      <AppHeroBalance {...hero} />
      <Pressable
        style={metaStyle}
        onPress={onEditPayAmount}
        hitSlop={MEASUREMENTS.hitSlop}
        accessibilityRole="button"
        accessibilityLabel={t("paychecks.changePayAmount", { source: sourceName })}
      >
        <AppCountUpText variant="meta" style={styles.shrink} amounts={metaAmounts} template={templateMeta} />
        <Ionicons name="create-outline" size={stacked ? 14 * fontScale : 14} color={colors.textMuted} />
      </Pressable>
      {shortfall !== null && canMoveBill ? (
        <Animated.View entering={FADE_ENTERING}>
          <Pressable
            style={shortRowStyle}
            onPress={onMoveBill}
            hitSlop={MEASUREMENTS.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={t("paychecks.moveBill")}
          >
            <Ionicons name="alert-circle" size={16} color={colors.destructive} />
            <AppText
              variant="meta"
              color="destructive"
              style={stacked ? undefined : styles.shortText}
            >
              {t("paychecks.shortBy", { amount: hero.money.format(shortfall) })}
            </AppText>
            <AppText variant="bodyStrong" color="primaryText">{t("paychecks.moveBill")}</AppText>
          </Pressable>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  source: {
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.base,
  },
  sourceStacked: {
    alignItems: "flex-start",
    gap: MEASUREMENTS.spacing.base,
  },
  sourceText: {
    flex: 1,
    gap: MEASUREMENTS.spacing.xs,
  },
  sourceTextStacked: {
    gap: MEASUREMENTS.spacing.xs,
  },
  shrink: {
    flexShrink: 1,
  },
  heroLabel: {
    marginTop: MEASUREMENTS.spacing.xl,
  },
  meta: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.sm + 2,
  },
  metaStacked: {
    alignItems: "flex-start",
  },
  shortText: {
    flex: 1,
  },
  shortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.md,
    marginTop: MEASUREMENTS.spacing.base,
  },
  shortRowStacked: {
    alignItems: "flex-start",
    gap: MEASUREMENTS.spacing.md,
    marginTop: MEASUREMENTS.spacing.base,
  },
});
