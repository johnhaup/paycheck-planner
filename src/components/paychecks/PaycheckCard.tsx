import { memo, useCallback, useMemo } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAccessibilityTextSize } from "@/hooks/useAccessibilityTextSize";
import { useColors } from "@/hooks/useColors";
import { useRowHighlight } from "@/hooks/useRowHighlight";
import { useT } from "@/hooks/useLocale";
import { formatWeekday } from "@/utils/dates";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppCard } from "@/components/AppCard";
import { AppDateTile } from "@/components/AppDateTile";
import { AppText } from "@/components/AppText";
import { AppCountUpText } from "@/components/AppCountUpText";
import { AppFormSection } from "@/components/AppFormSection";
import { AppWordWrapText } from "@/components/AppWordWrapText";
import { PaidProgress } from "@/components/paychecks/PaidProgress";
import { PaycheckExpenseRow } from "@/components/paychecks/PaycheckExpenseRow";
import type {
  EditAmountHandler,
  LinkTapHandler,
  PaycheckItem,
  TogglePaidHandler,
} from "@/components/paychecks/types";
import { DIM_ON_PRESS } from "@/constants/press";
import { billKey } from "@/utils/paycheckBills";

/** A pay amount too long for the card's width shrinks this far instead of breaking mid-number */
const AMOUNT_MIN_FONT_SCALE = 0.5;

interface Props {
  item: PaycheckItem;
  /**
   * Set on a regular-width screen, where a tap shows the paycheck beside the list: the card of the
   * one on show is outlined. Every card there keeps the outline's room so picking one moves nothing.
   */
  selected?: boolean;
  onPress: (payDate: string, sourceId: string) => void;
  onTogglePaid: TogglePaidHandler;
  onLinkTap: LinkTapHandler;
  onEditAmount: EditAmountHandler;
  onEditPayAmount: (payDate: string, sourceId: string) => void;
  onMoveBill: (payDate: string, sourceId: string) => void;
  onMoveExpense: EditAmountHandler;
}

export const PaycheckCard = memo(function PaycheckCard({
  item,
  selected,
  onPress,
  onTogglePaid,
  onLinkTap,
  onEditAmount,
  onEditPayAmount,
  onMoveBill,
  onMoveExpense,
}: Props) {
  const colors = useColors();
  const t = useT();
  const stacked = useAccessibilityTextSize();

  const handlePress = useCallback(() => {
    onPress(item.payDate, item.sourceId);
  }, [onPress, item.payDate, item.sourceId]);

  const handleEditPayAmount = useCallback(() => {
    onEditPayAmount(item.payDate, item.sourceId);
  }, [onEditPayAmount, item.payDate, item.sourceId]);

  const handleMoveBill = useCallback(() => {
    onMoveBill(item.payDate, item.sourceId);
  }, [onMoveBill, item.payDate, item.sourceId]);

  const payAmounts = useMemo(() => [item.payAmount], [item.payAmount]);
  const remainingAmounts = useMemo(() => [item.remaining], [item.remaining]);
  const shortAmounts = useMemo(() => [-item.remaining], [item.remaining]);
  const templatePay = useCallback((amounts: readonly string[]) => amounts[0], []);
  const templateLeft = useCallback(
    (amounts: readonly string[]) => t("paychecks.amountLeft", { amount: amounts[0] }),
    [t]
  );
  const templateShort = useCallback(
    (amounts: readonly string[]) => t("paychecks.shortBy", { amount: amounts[0] }),
    [t]
  );

  const shortRowStyle = useMemo(
    () => [stacked ? styles.shortRowStacked : styles.shortRow, { borderTopColor: colors.divider }],
    [stacked, colors]
  );
  const emptyRowStyle = useMemo(() => [styles.emptyRow, { borderTopColor: colors.divider }], [colors]);

  const headerHighlight = useRowHighlight(stacked ? styles.headerStacked : styles.header, colors.rowPressed, handlePress);
  const emptyRowHighlight = useRowHighlight(emptyRowStyle, colors.rowPressed, handlePress);
  const shortRowHighlight = useRowHighlight(shortRowStyle, colors.rowPressed, handleMoveBill);

  const cardStyle = useMemo(
    () =>
      selected === undefined
        ? styles.card
        : [styles.card, styles.selectable, { borderColor: selected ? colors.primary : "transparent" }],
    [selected, colors]
  );

  const accessibilityState = useMemo(() => (selected === undefined ? undefined : { selected }), [selected]);

  const billCount = item.expenses.length;
  const canMoveBill = item.remaining < 0 && item.paidCount < billCount;
  const weekday = formatWeekday(item.date);
  const meta =
    billCount === 0
      ? weekday
      : `${weekday} · ${t("paychecks.paidProgress", { paid: item.paidCount, total: billCount })}`;

  return (
    <AppCard style={cardStyle}>
      <Pressable
        {...headerHighlight}
        accessibilityRole="button"
        accessibilityState={accessibilityState}
        accessibilityHint={t("paychecks.opensPaycheck")}
      >
        <AppDateTile date={item.date} />
        <View style={stacked ? styles.headerTextStacked : styles.headerText}>
          {stacked ? (
            <AppWordWrapText variant="rowTitle">{item.sourceName}</AppWordWrapText>
          ) : (
            <AppText variant="rowTitle" numberOfLines={1}>{item.sourceName}</AppText>
          )}
          <AppText variant="meta">{meta}</AppText>
        </View>
        <View style={stacked ? styles.amountsStacked : styles.amounts}>
          <Pressable
            style={DIM_ON_PRESS}
            onPress={handleEditPayAmount}
            hitSlop={MEASUREMENTS.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={t("paychecks.changePayAmount", { source: item.sourceName })}
          >
            <AppCountUpText
              variant="rowTitle"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={AMOUNT_MIN_FONT_SCALE}
              alignEnd={!stacked}
              amounts={payAmounts}
              template={templatePay}
            />
          </Pressable>
          <AppCountUpText
            variant="meta"
            color={item.remaining < 0 ? "destructive" : "primaryText"}
            alignEnd={!stacked}
            amounts={remainingAmounts}
            template={templateLeft}
          />
        </View>
      </Pressable>
      <PaidProgress paid={item.paidCount} total={billCount} />
      {billCount > 0 ? (
        item.expenses.map((expense) => (
          <PaycheckExpenseRow
            key={expense.assignmentId || billKey(expense.expenseId, expense.dueDate)}
            expense={expense}
            payDate={item.payDate}
            sourceId={item.sourceId}
            onTogglePaid={onTogglePaid}
            onLinkTap={onLinkTap}
            onEditAmount={onEditAmount}
            onMove={onMoveExpense}
          />
        ))
      ) : (
        <Pressable {...emptyRowHighlight}>
          <AppText variant="meta" color="textMuted">{t("paychecks.noBillsYet")}</AppText>
        </Pressable>
      )}
      {canMoveBill ? (
        <AppFormSection>
          <Pressable
            {...shortRowHighlight}
            accessibilityRole="button"
            accessibilityLabel={t("paychecks.moveBill")}
          >
            <Ionicons name="alert-circle" size={16} color={colors.destructive} />
            <AppCountUpText
              variant="meta"
              color="destructive"
              style={stacked ? undefined : styles.shortText}
              amounts={shortAmounts}
              template={templateShort}
            />
            <AppText variant="bodyStrong" color="primaryText">{t("paychecks.moveBill")}</AppText>
          </Pressable>
        </AppFormSection>
      ) : null}
    </AppCard>
  );
});

const styles = StyleSheet.create({
  card: {
    marginBottom: MEASUREMENTS.spacing.base,
  },
  selectable: {
    borderWidth: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.base,
    padding: MEASUREMENTS.spacing.lg,
  },
  headerStacked: {
    alignItems: "flex-start",
    gap: MEASUREMENTS.spacing.base,
    padding: MEASUREMENTS.spacing.lg,
  },
  headerText: {
    flex: 1,
    gap: MEASUREMENTS.spacing.xs,
  },
  headerTextStacked: {
    gap: MEASUREMENTS.spacing.xs,
  },
  amounts: {
    alignItems: "flex-end",
    gap: MEASUREMENTS.spacing.xs,
  },
  amountsStacked: {
    gap: MEASUREMENTS.spacing.xs,
  },
  emptyRow: {
    paddingHorizontal: MEASUREMENTS.spacing.lg,
    paddingVertical: MEASUREMENTS.spacing.base,
    borderTopWidth: 1,
  },
  shortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.md,
    paddingHorizontal: MEASUREMENTS.spacing.lg,
    paddingVertical: MEASUREMENTS.spacing.base,
    borderTopWidth: 1,
  },
  shortRowStacked: {
    alignItems: "flex-start",
    gap: MEASUREMENTS.spacing.md,
    paddingHorizontal: MEASUREMENTS.spacing.lg,
    paddingVertical: MEASUREMENTS.spacing.base,
    borderTopWidth: 1,
  },
  shortText: {
    flex: 1,
  },
});
