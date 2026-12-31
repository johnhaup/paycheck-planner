import { type ComponentRef, type RefObject, useCallback, useMemo } from "react";
import { FlatList, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useTourTarget } from "@johnhaup/app-kit/tour";
import { useT } from "@/hooks/useLocale";
import { useProGate } from "@/hooks/useProGate";
import { LARGE_TITLE_LIST } from "@/constants/direction";
import { AppSectionHeader } from "@/components/AppSectionHeader";
import { PaycheckCell, PaycheckCellLayoutsContext } from "@/components/paychecks/PaycheckCell";
import { ProUnlockRow } from "@/components/paychecks/ProUnlockRow";
import { Welcome } from "@/components/paychecks/Welcome";
import type { PaycheckScroll } from "@/hooks/usePaycheckScroll";
import type { PaycheckItem, PaycheckRow } from "@/components/paychecks/types";

// Reanimated's own Animated.FlatList takes the cell renderer for itself
const AnimatedPaycheckList = Animated.createAnimatedComponent(FlatList<PaycheckRow>);
const INITIAL_ROWS_AFTER_HOME = 6;
// In screen heights, the unit of `windowSize`
const ALL_ROWS_WINDOW = 1000;

function keyExtractor(row: PaycheckRow) {
  return row.paycheck.key;
}

interface Props {
  scroll: PaycheckScroll;
  rows: PaycheckRow[];
  homeIndex: number;
  hasIncome: boolean;
  /** Free with income from before this month: the first row opens the paywall for earlier months */
  showEarlierMonths: boolean;
  renderPaycheck: (info: { item: PaycheckItem }) => React.ReactElement;
  contentContainerStyle: StyleProp<ViewStyle>;
  onAddIncome: () => void;
  onTrySample: () => void;
  /** Welcome, measured when the sample data replaces it */
  welcomeRef: RefObject<ComponentRef<typeof View> | null>;
}

/**
 * The Paychecks list, the screen's root view so iOS collapses the large title. Its content starts with an
 * empty spacer the header's height: the header is drawn over it, not inside the list.
 */
export function PaychecksList({
  scroll,
  rows,
  homeIndex,
  hasIncome,
  showEarlierMonths,
  renderPaycheck,
  contentContainerStyle,
  onAddIncome,
  onTrySample,
  welcomeRef,
}: Props) {
  const t = useT();
  const { isPro, openPaywall } = useProGate();
  const { list, scrollHandler, handleScrollToTop, handleTouchStart, handleTouchEnd, handleListLayout, handleContentSizeChange } =
    scroll;
  // The Paychecks tour lights the first card
  const { ref: firstCardRef, onLayout: onFirstCardLayout } = useTourTarget("paychecksCard");

  // Each month's title scrolls with its first card
  const renderItem = useCallback(
    ({ item, index }: { item: PaycheckRow; index: number }) => (
      <>
        {index === 0 && showEarlierMonths ? <ProUnlockRow label={t("pro.earlierMonths")} onPress={openPaywall} /> : null}
        {item.monthStart ? (
          <AppSectionHeader
            title={t("paychecks.monthPaychecks", { month: item.month.longLabel })}
            trailing={String(item.month.paychecks.length)}
          />
        ) : null}
        {/* The same tree in every row, so a row that becomes the first keeps its card; the others flatten away */}
        <View
          ref={index === 0 ? firstCardRef : undefined}
          onLayout={index === 0 ? onFirstCardLayout : undefined}
          collapsable={index === 0 ? false : undefined}
        >
          {renderPaycheck({ item: item.paycheck })}
        </View>
      </>
    ),
    [renderPaycheck, showEarlierMonths, openPaywall, t, firstCardRef, onFirstCardLayout]
  );

  const cellLayouts = useMemo(
    () => ({ rowLayouts: scroll.rowLayouts, fade: scroll.swapStyle }),
    [scroll.rowLayouts, scroll.swapStyle]
  );

  const listHeader = useMemo(
    () => (hasIncome ? <Animated.View style={scroll.spacerStyle} /> : undefined),
    [hasIncome, scroll.spacerStyle]
  );

  const listFooter = useMemo(
    () =>
      hasIncome ? (
        <Animated.View style={scroll.swapStyle}>
          {isPro ? null : <ProUnlockRow label={t("pro.features.projection")} onPress={openPaywall} />}
          <Animated.View style={scroll.tailStyle} />
        </Animated.View>
      ) : undefined,
    [hasIncome, isPro, openPaywall, scroll.tailStyle, scroll.swapStyle, t]
  );

  const listEmpty = useMemo(
    () =>
      hasIncome ? undefined : (
        <Animated.View ref={welcomeRef} style={scroll.swapStyle}>
          <Welcome onAddIncome={onAddIncome} onTrySample={onTrySample} />
        </Animated.View>
      ),
    [hasIncome, onAddIncome, onTrySample, scroll.swapStyle, welcomeRef]
  );

  const listStyle = useMemo(() => [styles.list, LARGE_TITLE_LIST, scroll.listHiddenStyle], [scroll.listHiddenStyle]);

  return (
    <PaycheckCellLayoutsContext value={cellLayouts}>
      <AnimatedPaycheckList
        ref={list}
        style={listStyle}
        data={rows}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        CellRendererComponent={PaycheckCell}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        ListEmptyComponent={listEmpty}
        // Every row before the current paycheck, so the opening position is measured at once
        initialNumToRender={homeIndex + INITIAL_ROWS_AFTER_HOME}
        // Every row stays mounted; the list only spreads mounting them over the first second. A row's
        // position is then always measured, which every scroll the app runs is aimed at.
        windowSize={ALL_ROWS_WINDOW}
        // Hands the cells the same renderItem while it is unchanged; without it FlatList wraps it anew on
        // every render and re-renders every mounted row (HAU-867)
        strictMode
        // Android clipped every row away under the old sticky header; clipping buys little here
        removeClippedSubviews={false}
        onScrollToTop={handleScrollToTop}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onLayout={handleListLayout}
        onContentSizeChange={handleContentSizeChange}
        contentInsetAdjustmentBehavior="automatic"
        // The top of a large-title list is a negative offset, which a scroll command would otherwise clamp to 0
        scrollToOverflowEnabled
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      />
    </PaycheckCellLayoutsContext>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
});
