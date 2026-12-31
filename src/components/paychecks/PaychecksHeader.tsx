import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, { useAnimatedReaction } from "react-native-reanimated";
import { GestureDetector } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { useTourTarget } from "@johnhaup/app-kit/tour";
import { format } from "date-fns";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/useColors";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { useT } from "@/hooks/useLocale";
import { useProGate } from "@/hooks/useProGate";
import { MEASUREMENTS } from "@/constants/measurements";
import { DIM_ON_PRESS } from "@/constants/press";
import { AppText } from "@/components/AppText";
import { AppHeroAmount, type HeroAmountRef } from "@/components/AppHeroAmount";
import { AppCountUpText } from "@/components/AppCountUpText";
import { MonthBarChart } from "@/components/paychecks/MonthBarChart";
import { ShortfallLine } from "@/components/paychecks/ShortfallLine";
import { formatShortDate } from "@/utils/dates";
import type { PaycheckScroll } from "@/hooks/usePaycheckScroll";
import type { MonthGroup, PaycheckRow } from "@/components/paychecks/types";

const TODAY_ICON_SIZE = 22;

interface Props {
  scroll: PaycheckScroll;
  months: MonthGroup[];
  rows: PaycheckRow[];
  homeIndex: number;
  /** Where Today goes: the current paycheck's row key, or the top of the list */
  homeTarget: string;
  /** Physical side padding, the list content's own, so the header lines up with the rows */
  paddingLeft: number;
  paddingRight: number;
  /** The left-over amount, for the screen reader's cursor when Welcome gives way to the budget */
  heroRef: HeroAmountRef;
}

/**
 * The Paychecks header (hero, meta line, short-paycheck line, month chart), drawn over the top of the
 * list rather than inside it. Where it sits and how far it has collapsed come from the scroll model on the
 * UI thread; React state here holds only its text, the month it describes. That state lives in this
 * component so a month change re-renders the header, never the rows.
 */
export function PaychecksHeader({
  scroll,
  months,
  rows,
  homeIndex,
  homeTarget,
  paddingLeft,
  paddingRight,
  heroRef,
}: Props) {
  const colors = useColors();
  const t = useT();
  const { format: formatMoney } = useMoneyFormat();
  const { isPro, openPaywall } = useProGate();
  const { topMonth, monthProgress, glideMonth, scrollToRow, headerHeight } = scroll;
  const [monthKey, setMonthKey] = useState<string | undefined>(undefined);
  const { ref: amountRef, onLayout: onAmountTargetLayout } = useTourTarget("paychecksAmount");
  const chartTarget = useTourTarget("paychecksChart");

  const homeMonth = rows[homeIndex]?.month;
  const selectedMonth =
    months.find((m) => m.key === monthKey) ?? homeMonth ?? months[0];
  const isAwayFromToday = selectedMonth !== homeMonth;

  // The HAU-440 floor: the summary never shrinks while the data stays the same, at one width (HAU-625)
  const [floor, setFloor] = useState({ months, width: 0, height: 0 });
  if (floor.months !== months) setFloor({ months, width: 0, height: 0 });

  const handleTopMonth = useCallback(
    (index: number) => setMonthKey(months[index]?.key),
    [months],
  );

  // A drag names the month at the top. A scroll the app runs names the month it is going to from its first
  // frame, whoever started it (a tapped month, the tour's way to the top), and passes the rest
  useAnimatedReaction(
    () => (glideMonth.value >= 0 ? glideMonth.value : topMonth.value),
    (index, previous) => {
      if (index >= 0 && index !== previous) scheduleOnRN(handleTopMonth, index);
    },
    [handleTopMonth],
  );

  const scrollToRowIndex = useCallback(
    (rowIndex: number) => {
      const row = rows[rowIndex];
      if (!row) return;
      setMonthKey(row.month.key);
      scrollToRow(row.paycheck.key, row.monthIndex);
    },
    [rows, scrollToRow],
  );

  const handleSelectMonth = useCallback(
    (key: string) =>
      scrollToRowIndex(rows.findIndex((row) => row.month.key === key)),
    [rows, scrollToRowIndex],
  );

  const handleTodayPress = useCallback(() => {
    const row = rows[homeIndex];
    if (!row) return;
    setMonthKey(row.month.key);
    scrollToRow(homeTarget, row.monthIndex);
  }, [rows, homeIndex, homeTarget, scrollToRow]);

  const handleSummaryLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setFloor((current) => {
      if (width === current.width)
        return height > current.height ? { ...current, height } : current;
      // A fold lays the header out at a passing narrow width on its way to the new one (iPhone Duo), where
      // its text wraps and it grows. At a new width a height no taller than the old floor may be the floor
      // itself: drop it and measure again (HAU-625).
      return {
        ...current,
        width,
        height: height > current.height ? height : 0,
      };
    });
    onAmountTargetLayout(event);
  }, [onAmountTargetLayout]);

  // The first short paycheck still to come, outside the month on screen if there is one; the chart's
  // red bar is easy to miss. The line shows whichever month is on screen, so the header keeps its height.
  const shortIndex = useMemo(() => {
    const isShortAhead = (row: PaycheckRow, index: number) =>
      index >= homeIndex && row.paycheck.remaining < 0;
    const elsewhere = rows.findIndex(
      (row, index) => isShortAhead(row, index) && row.month !== selectedMonth,
    );
    return elsewhere >= 0 ? elsewhere : rows.findIndex(isShortAhead);
  }, [rows, homeIndex, selectedMonth]);
  const short = rows[shortIndex];
  const handleShowShort = useCallback(
    () => scrollToRowIndex(shortIndex),
    [scrollToRowIndex, shortIndex],
  );
  const shortLabel = short
    ? t("paychecks.shortAhead", {
        date: formatShortDate(short.paycheck.date),
        source: short.paycheck.sourceName,
        amount: formatMoney(-short.paycheck.remaining),
      })
    : undefined;

  const heroMetaAmounts = useMemo(
    () => [selectedMonth?.income ?? 0, selectedMonth?.assigned ?? 0],
    [selectedMonth?.income, selectedMonth?.assigned],
  );
  const templateHeroMeta = useCallback(
    ([income, assigned]: readonly string[]) =>
      t("paychecks.heroMeta", {
        income,
        assigned,
      }),
    [t],
  );

  const containerStyle = useMemo(
    () => [styles.container, { paddingLeft, paddingRight }, scroll.headerStyle],
    [paddingLeft, paddingRight, scroll.headerStyle],
  );
  const headerStyle = useMemo(
    () => [styles.header, { backgroundColor: colors.screenBackground }],
    [colors],
  );
  const summaryFloorStyle = useMemo(
    () => ({ minHeight: floor.height }),
    [floor.height],
  );
  const dividerStyle = useMemo(
    () => [
      styles.divider,
      { backgroundColor: colors.border },
      scroll.dividerStyle,
    ],
    [colors, scroll.dividerStyle],
  );

  // Without the header the list has no room to keep for it
  useEffect(() => () => headerHeight.set(0), [headerHeight]);

  if (!selectedMonth) return null;

  // Only the controls take touches: a vertical drag on them scrolls the list through `headerPan`, and a drag
  // anywhere else on the header falls through to the list under it
  return (
    <Animated.View style={containerStyle} pointerEvents="box-none">
      <GestureDetector gesture={scroll.headerPan}>
        <View
          style={headerStyle}
          pointerEvents="box-none"
          onLayout={scroll.handleHeaderLayout}
        >
          <Animated.View style={scroll.summaryStyle} pointerEvents="box-none">
            <View
              ref={amountRef}
              collapsable={false}
              style={summaryFloorStyle}
              onLayout={handleSummaryLayout}
              pointerEvents="box-none"
            >
              <View style={styles.heroLabelRow} pointerEvents="box-none">
                <View style={styles.heroLabel} pointerEvents="none">
                  <AppText variant="meta">
                    {t("paychecks.leftAfterBills", {
                      month: selectedMonth.longLabel,
                    })}
                  </AppText>
                </View>
                {isAwayFromToday ? (
                  <Pressable
                    style={DIM_ON_PRESS}
                    onPress={handleTodayPress}
                    hitSlop={MEASUREMENTS.hitSlop}
                    accessibilityRole="button"
                    accessibilityLabel={t("paychecks.goToThisMonth")}
                  >
                    <Ionicons
                      name="today-outline"
                      size={TODAY_ICON_SIZE}
                      color={colors.primaryText}
                    />
                  </Pressable>
                ) : null}
              </View>
              <View pointerEvents="none">
                <AppHeroAmount amount={selectedMonth.remaining} amountRef={heroRef} />
                <AppCountUpText
                  variant="meta"
                  style={styles.heroMeta}
                  amounts={heroMetaAmounts}
                  template={templateHeroMeta}
                />
              </View>
            </View>
            <ShortfallLine
              label={shortLabel}
              onPress={handleShowShort}
              collapse={scroll.collapse}
              floorKey={months}
            />
          </Animated.View>
          <View style={styles.chart} pointerEvents="box-none" {...chartTarget}>
            <MonthBarChart
              months={months}
              selectedKey={selectedMonth.key}
              currentKey={format(new Date(), "yyyy-MM")}
              onSelect={handleSelectMonth}
              onLockedPress={isPro ? undefined : openPaywall}
              collapse={scroll.collapse}
              monthProgress={monthProgress}
            />
          </View>
          <Animated.View style={dividerStyle} pointerEvents="none" />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  header: {
    // Bleed past the list gutter so cards never peek out beside the pinned header
    marginHorizontal: -MEASUREMENTS.spacing.gutter,
    paddingHorizontal: MEASUREMENTS.spacing.gutter,
    paddingTop: MEASUREMENTS.spacing.md,
    paddingBottom: MEASUREMENTS.spacing.base,
  },
  divider: {
    position: "absolute",
    start: 0,
    end: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  heroLabelRow: {
    // Reserve the icon's height so the hero does not jump when it appears
    minHeight: TODAY_ICON_SIZE,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: MEASUREMENTS.spacing.md,
  },
  heroLabel: {
    flexShrink: 1,
  },
  heroMeta: {
    marginTop: MEASUREMENTS.spacing.xs,
  },
  chart: {
    marginTop: MEASUREMENTS.spacing.xl,
    marginHorizontal: -MEASUREMENTS.spacing.gutter,
  },
});
