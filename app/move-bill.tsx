import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStore } from "@/store";
import { useColors } from "@/hooks/useColors";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { useT } from "@/hooks/useLocale";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useGutters } from "@/hooks/useGutters";
import { useSheetColumn } from "@/hooks/useSheetColumn";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { InvalidLink } from "@/components/InvalidLink";
import { AppChip } from "@/components/AppChip";
import { AppButton } from "@/components/AppButton";
import { AppFloatingBar, useFloatingBar } from "@/components/AppFloatingBar";
import {
  PaycheckPicker,
  getUpcomingPaycheckChoices,
  type PaycheckChoice,
} from "@/components/expenseForm/components/PaycheckPicker";
import { getPaycheck, isLocalDate, parseLocalDate } from "@/utils/payDates";
import { buildPaycheckItem } from "@/utils/paycheckMonths";
import { billKey, paycheckHasBill } from "@/utils/paycheckBills";
import { formatMonthDay, formatShortDate } from "@/utils/dates";
import { withUndo } from "@/utils/undo";

export default function MoveBillScreen() {
  const router = useRouter();
  const colors = useColors();
  const { format: formatMoney } = useMoneyFormat();
  const t = useT();
  const { payDate, sourceId, expenseId: initialExpenseId, dueDate: initialDueDate } = useLocalSearchParams<{
    payDate: string;
    sourceId: string;
    expenseId?: string;
    /** With `expenseId`, for an every-2-weeks bill: which of its due dates */
    dueDate?: string;
  }>();
  const incomeSources = useStore((s) => s.incomeSources);
  const expenses = useStore((s) => s.expenses);
  const assignments = useStore((s) => s.assignments);
  const paycheckOverrides = useStore((s) => s.paycheckOverrides);
  const moveExpense = useStore((s) => s.moveExpense);

  const from = useMemo<PaycheckChoice>(() => ({ payDate, sourceId }), [payDate, sourceId]);

  const item = useMemo(() => {
    const source = incomeSources.find((s) => s.id === sourceId);
    const paycheck = source && isLocalDate(payDate) ? getPaycheck(source, payDate) : undefined;
    return source && paycheck
      ? buildPaycheckItem(source, paycheck, expenses, assignments, paycheckOverrides)
      : undefined;
  }, [incomeSources, sourceId, payDate, expenses, assignments, paycheckOverrides]);

  // Largest unpaid bill first: it's the one most likely to clear the shortfall
  const bills = useMemo(
    () =>
      (item?.expenses ?? [])
        .filter((e) => !e.paid)
        .sort((a, b) => b.amount - a.amount)
        .map((bill) => ({ ...bill, key: billKey(bill.expenseId, bill.dueDate) })),
    [item]
  );

  // A paycheck can carry an every-2-weeks bill twice, so a bill is picked by bill and due date
  const [selectedKey, setSelectedKey] = useState<string | undefined>(() => {
    const initialKey = initialExpenseId ? billKey(initialExpenseId, initialDueDate) : undefined;
    return (bills.find((b) => b.key === initialKey) ?? bills[0])?.key;
  });
  const selected = useMemo(() => bills.find((b) => b.key === selectedKey), [bills, selectedKey]);
  const expenseId = selected?.expenseId;
  const dueDate = selected?.dueDate;
  const [target, setTarget] = useState<PaycheckChoice | undefined>();

  const isFrom = useCallback(
    (choice: PaycheckChoice) => choice.payDate === payDate && choice.sourceId === sourceId,
    [payDate, sourceId]
  );
  const hasBill = useCallback(
    (choice: PaycheckChoice) =>
      !!expenseId && paycheckHasBill({ incomeSources, expenses, assignments }, expenseId, choice, dueDate),
    [expenseId, dueDate, incomeSources, expenses, assignments]
  );
  // A paycheck holds one occurrence of a bill, so one that already has it is no target
  const excludeTarget = useCallback(
    (choice: PaycheckChoice) => isFrom(choice) || hasBill(choice),
    [isFrom, hasBill]
  );

  const choices = useMemo(
    () => getUpcomingPaycheckChoices(incomeSources, new Date(), excludeTarget),
    [incomeSources, excludeTarget]
  );
  const someHidden = useMemo(
    () => getUpcomingPaycheckChoices(incomeSources, new Date(), isFrom).some(hasBill),
    [incomeSources, isFrom, hasBill]
  );
  const selectedTarget = useMemo(
    () =>
      choices.find((c) => c.payDate === target?.payDate && c.sourceId === target?.sourceId) ?? choices[0],
    [choices, target]
  );
  const payee = selected?.payee ?? "";

  const handleMove = useCallback(() => {
    if (!expenseId || !selectedTarget) {
      return;
    }
    const targetDate = formatShortDate(parseLocalDate(selectedTarget.payDate));
    withUndo(t("toasts.billMoved", { payee, date: targetDate }), () =>
      moveExpense(expenseId, from, selectedTarget, dueDate)
    );
    router.back();
  }, [expenseId, dueDate, selectedTarget, payee, moveExpense, from, router, t]);

  const bottomPadding = useBottomPadding();
  const gutters = useGutters();
  const sheetColumn = useSheetColumn();
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset } = useSafeAreaInsets();
  // A fit-to-contents sheet cannot grow past the top of the screen. At large text sizes the chips are
  // taller than that, so the body is capped to the window (as in AmountSheet): the chips scroll under
  // Move, which floats above the navigation bar (Android) or the home indicator (iOS).
  const bar = useFloatingBar();
  const containerStyle = useMemo(
    () => [
      styles.container,
      { backgroundColor: colors.modalBackground, maxHeight: windowHeight - topInset - MEASUREMENTS.spacing.lg },
      gutters,
      sheetColumn,
    ],
    [colors, windowHeight, topInset, gutters, sheetColumn]
  );
  const barStyle = useMemo(() => [styles.bar, gutters, bottomPadding], [gutters, bottomPadding]);

  // Nothing in the app opens this sheet without a paycheck: a link from outside is ignored (#523)
  if (!item) {
    return <InvalidLink />;
  }

  const date = formatShortDate(parseLocalDate(payDate));
  const subtitle =
    item.remaining < 0
      ? t("moveBillSheet.subtitle", { amount: formatMoney(-item.remaining), date })
      : t("moveBillSheet.fromPaycheck", { date, source: item.sourceName });
  const canMove = !!expenseId && !!selectedTarget;

  return (
    // Never flattened, and an empty view ahead of the ScrollView: see AmountSheet
    <View style={containerStyle} collapsable={false}>
      <View collapsable={false} />
      <ScrollView
        alwaysBounceVertical={false}
        contentContainerStyle={bar.contentPadding}
        scrollIndicatorInsets={bar.scrollIndicatorInsets}
      >
        <View style={styles.heading}>
          <AppText variant="title">{t("moveBillSheet.title")}</AppText>
          <AppText variant="meta">{subtitle}</AppText>
        </View>

        <AppText variant="section" style={styles.label}>{t("moveBillSheet.bill")}</AppText>
        {bills.length === 0 ? (
          <AppText variant="meta">{t("moveBillSheet.noBills")}</AppText>
        ) : (
          <View style={styles.chipRow}>
            {bills.map((bill) => (
              <AppChip
                key={bill.key}
                label={t("moveBillSheet.billLabel", {
                  payee: bill.dueDate
                    ? `${bill.payee} · ${formatMonthDay(parseLocalDate(bill.dueDate))}`
                    : bill.payee,
                  amount: formatMoney(bill.amount),
                })}
                value={bill.key}
                selected={bill.key === selectedKey}
                onSelect={setSelectedKey}
              />
            ))}
          </View>
        )}

        <AppText variant="section" style={styles.label}>{t("moveBillSheet.toPaycheck")}</AppText>
        {selectedTarget ? (
          <PaycheckPicker value={selectedTarget} exclude={excludeTarget} onChange={setTarget} />
        ) : (
          <AppText variant="meta">{t("moveBillSheet.noPaychecks")}</AppText>
        )}
        {someHidden ? (
          <AppText variant="meta" style={styles.reason} testID="moveBill-alreadyHasBill">
            {t("moveBillSheet.alreadyHasBill", { payee })}
          </AppText>
        ) : null}
      </ScrollView>

      <AppFloatingBar onLayout={bar.onLayout} contentStyle={barStyle}>
        <AppButton title={t("common.move")} onPress={handleMove} disabled={!canMove} />
      </AppFloatingBar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: MEASUREMENTS.spacing.xxl,
  },
  heading: {
    gap: MEASUREMENTS.spacing.xs,
  },
  label: {
    marginTop: MEASUREMENTS.spacing.xxl,
    marginBottom: MEASUREMENTS.spacing.md + 2,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: MEASUREMENTS.spacing.md,
  },
  reason: {
    marginTop: MEASUREMENTS.spacing.md,
  },
  bar: {
    paddingBottom: MEASUREMENTS.spacing.bottom,
  },
});
