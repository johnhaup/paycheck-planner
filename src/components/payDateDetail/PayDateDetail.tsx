import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardEvents,
  type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import { useNavigation, useRouter } from "expo-router";
import { useStore } from "@/store";
import { openPaymentLink } from "@/utils/links";
import { useThemeStore } from "@/stores/themeStore";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { AppSectionHeader } from "@/components/AppSectionHeader";
import { PayDateSummary } from "@/components/payDateDetail/PayDateSummary";
import { PayDateExpenseRow } from "@/components/payDateDetail/PayDateExpenseRow";
import { OneTimeExpenseForm } from "@/components/payDateDetail/OneTimeExpenseForm";
import { MarkAllPaidButton, markAllPaidHeaderOptions } from "@/components/payDateDetail/MarkAllPaidButton";
import { usePaycheckBills } from "@/hooks/usePaycheckBills";
import { billKey, billsFirst } from "@/utils/paycheckBills";
import { getRecentOneTimeExpenses } from "@/utils/recentOneTimeExpenses";
import { getPayAmount } from "@/utils/paycheckMonths";
import { askForReview, isAssignmentPaid } from "@/services/reviewPrompt";
import { useProGate } from "@/hooks/useProGate";
import type { Expense } from "@/types";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { AppAnimatedListCell } from "@/components/AppAnimatedListCell";

type ListItem =
  | { key: string; type: "header" | "one-time-form" | "empty" }
  | { key: string; type: "section-title"; title: string; trailing?: string }
  | {
      key: string;
      type: "assigned" | "unassigned" | "recent";
      expense: Expense;
      /** Assigned rows of an every-2-weeks bill: the due date the row is for */
      dueDate?: string;
      /** Recent rows: the amount it is added again with */
      amount?: number;
      isFirst: boolean;
      isLast: boolean;
    };

function keyExtractor(item: ListItem) {
  return item.key;
}

type Navigation = {
  setOptions(options: ReturnType<typeof markAllPaidHeaderOptions>): void;
};

interface Props {
  payDate: string;
  sourceId: string;
  /** Side and bottom padding for where the list is shown */
  contentContainerStyle: StyleProp<ViewStyle>;
  /**
   * Beside the Paychecks list on a regular-width screen instead of on its own screen: there is no
   * navigation bar of its own to hold "Mark all paid", so it sits in the summary.
   */
  embedded?: boolean;
}

/** Recent one-time expenses offered on the pay date */
const RECENT_LIMIT = 5;

/** A row not on this paycheck has no paid toggle, remove or amount control */
function noop() {}

/**
 * One paycheck: what is left, its bills, recent one-time expenses to add again, the bills that
 * could be added, and a one-time expense form.
 */
export function PayDateDetail({ payDate, sourceId, contentContainerStyle, embedded }: Props) {
  const router = useRouter();
  const navigation = useNavigation<Navigation>();
  const colors = useColors();
  const contentStyle = useMemo(() => [styles.listContent, contentContainerStyle], [contentContainerStyle]);
  const t = useT();
  const expenses = useStore((s) => s.expenses);
  const assignments = useStore((s) => s.assignments);
  const paycheckOverrides = useStore((s) => s.paycheckOverrides);
  const assignExpense = useStore((s) => s.assignExpense);
  const addExpense = useStore((s) => s.addExpense);
  const unassignExpense = useStore((s) => s.unassignExpense);
  const togglePaid = useStore((s) => s.togglePaid);
  const autoMarkPaid = useThemeStore((s) => s.autoMarkPaidOnLinkTap);
  // Changing one paycheck's bill or pay amount is Pro
  const { gate } = useProGate();

  const { incomeSource, bills, assignedByKey, unpaid } = usePaycheckBills(payDate, sourceId);

  const handleAssign = useCallback(
    (expenseId: string) => {
      assignExpense(expenseId, payDate, sourceId);
    },
    [assignExpense, payDate, sourceId]
  );

  const handleUnassign = useCallback(
    (expenseId: string, dueDate?: string) => {
      const entry = assignedByKey.get(billKey(expenseId, dueDate));
      if (entry) {
        unassignExpense(entry.assignmentId);
      }
    },
    [unassignExpense, assignedByKey]
  );

  const handleTogglePaid = useCallback(
    (expenseId: string, dueDate?: string) => {
      const entry = assignedByKey.get(billKey(expenseId, dueDate));
      const id = entry?.assignmentId ?? assignExpense(expenseId, payDate, sourceId, dueDate);
      togglePaid(id);
      if (!entry?.paid) askForReview("bill-paid", () => isAssignmentPaid(id));
    },
    [assignedByKey, togglePaid, assignExpense, payDate, sourceId]
  );

  const handleEditAmount = useMemo(
    () =>
      gate((expenseId: string, dueDate?: string) => {
        router.push({
          pathname: "/expense-amount",
          params: { expenseId, payDate, sourceId, ...(dueDate ? { dueDate } : {}) },
        });
      }),
    [gate, router, payDate, sourceId]
  );

  const handleEditPayAmount = useMemo(
    () =>
      gate(() => {
        router.push({
          pathname: "/paycheck-amount",
          params: { payDate, sourceId },
        });
      }),
    [gate, router, payDate, sourceId]
  );

  const handleMoveBill = useCallback(() => {
    router.push({
      pathname: "/move-bill",
      params: { payDate, sourceId },
    });
  }, [router, payDate, sourceId]);

  const handleOpenLink = useCallback(
    (link: string, expenseId: string, dueDate?: string) => {
      openPaymentLink(link);
      if (autoMarkPaid) {
        const entry = assignedByKey.get(billKey(expenseId, dueDate));
        if (entry && !entry.paid) {
          togglePaid(entry.assignmentId);
        } else if (!entry) {
          const id = assignExpense(expenseId, payDate, sourceId, dueDate);
          togglePaid(id);
        }
      }
    },
    [autoMarkPaid, assignedByKey, togglePaid, assignExpense, payDate, sourceId]
  );

  // One-time bills live on a single paycheck; they're moved from the expense form, not added twice
  const scheduledElsewhereIds = useMemo(() => {
    const oneTimeIds = new Set(expenses.filter((e) => !e.isRecurring).map((e) => e.id));
    return new Set(
      assignments
        .filter((a) => oneTimeIds.has(a.expenseId) && !(a.payDate === payDate && a.employerId === sourceId))
        .map((a) => a.expenseId)
    );
  }, [expenses, assignments, payDate, sourceId]);

  const unassignedExpenses = useMemo(() => {
    const onPaycheck = new Set(bills.map((b) => b.expense.id));
    return expenses.filter((e) => !onPaycheck.has(e.id) && !scheduledElsewhereIds.has(e.id)).sort(billsFirst);
  }, [expenses, bills, scheduledElsewhereIds]);

  const recentExpenses = useMemo(
    () => getRecentOneTimeExpenses(expenses, assignments, sourceId, payDate).slice(0, RECENT_LIMIT),
    [expenses, assignments, sourceId, payDate]
  );

  // A recent one-time expense is added as a new one on this paycheck, like the one-time form does
  const handleAddRecent = useCallback(
    (expenseId: string) => {
      const recent = recentExpenses.find((r) => r.expense.id === expenseId);
      if (!recent) return;
      const { payee, link, kind, icon } = recent.expense;
      const id = addExpense({
        payee: payee.trim(),
        amount: recent.amount,
        isRecurring: false,
        dueDate: payDate,
        ...(link ? { link } : {}),
        ...(kind ? { kind } : {}),
        ...(icon ? { icon } : {}),
      });
      assignExpense(id, payDate, sourceId);
    },
    [recentExpenses, addExpense, assignExpense, payDate, sourceId]
  );

  // Tapping a recent row's link only opens it: the row is not a bill on any paycheck yet
  const handleOpenRecentLink = useCallback((link: string) => {
    openPaymentLink(link);
  }, []);

  const totalAssigned = useMemo(
    () =>
      bills.reduce((sum, b) => sum + (assignedByKey.get(b.key)?.amount ?? b.expense.amount), 0),
    [bills, assignedByKey]
  );

  const payAmount = useMemo(
    () => (incomeSource ? getPayAmount(incomeSource, payDate, paycheckOverrides) : 0),
    [incomeSource, payDate, paycheckOverrides]
  );

  const remaining = useMemo(() => payAmount - totalAssigned, [payAmount, totalAssigned]);

  const canMoveBill = unpaid.length > 0;

  // The route's options (app/(tabs)/(paychecks)/_layout.tsx) put "Mark all paid" in the bar at push time,
  // so this only follows a later change (#191), or a theme change, which recolours the native item.
  const buttonInBar = useRef(`${canMoveBill}${colors.primaryText}`);

  // The inline one-time expense form sits at the bottom of the list, so the list itself scrolls it
  // clear of the keyboard: the focused field with the rest of the card below it (next field, Add).
  // When the keyboard closes the list stays put (#292): the default `insets` mode, or a scroll back to
  // where it was before the keyboard, left Cancel and Add under the tab bar, because React Native's
  // scroll limits do not count the tab bar inset that `contentInsetAdjustmentBehavior` adds.
  const [formKeyboardOffset, setFormKeyboardOffset] = useState<number>();
  const listRef = useRef<FlatList<ListItem>>(null);
  const renderScrollComponent = useCallback(
    (props: ScrollViewProps) => (
      <KeyboardAwareScrollView
        {...props}
        bottomOffset={formKeyboardOffset ?? MEASUREMENTS.keyboardOffset}
        mode="layout"
        disableScrollOnKeyboardHide
      />
    ),
    [formKeyboardOffset]
  );

  // Android: Payee is focused as the form mounts, and the scroll view does not follow it while the
  // keyboard opens; only the first keystroke brought the form up (#360). Once the keyboard is up,
  // scroll the focused field (and the rest of the card, through `bottomOffset`) above it.
  const formFocused = formKeyboardOffset !== undefined;
  useEffect(() => {
    if (Platform.OS !== "android" || !formFocused) return;
    const subscription = KeyboardEvents.addListener("keyboardDidShow", () => {
      // FlatList puts its own ref on the scroll component; through it we reach the keyboard-aware one
      const scrollView = listRef.current?.getNativeScrollRef() as unknown as
        | KeyboardAwareScrollViewRef
        | null
        | undefined;
      scrollView?.assureFocusedInputVisible?.();
    });
    return () => subscription.remove();
  }, [formFocused]);

  const listData = useMemo(() => {
    const items: ListItem[] = [
      { key: "header", type: "header" },
      {
        key: "assigned-title",
        type: "section-title",
        title: t("payDate.thisPaycheck"),
        trailing: String(bills.length),
      },
    ];

    if (bills.length === 0) {
      items.push({ key: "empty", type: "empty" });
    }
    bills.forEach((bill, i) => {
      items.push({
        key: `assigned-${bill.key}`,
        type: "assigned",
        expense: bill.expense,
        dueDate: bill.dueDate,
        isFirst: i === 0,
        isLast: i === bills.length - 1,
      });
    });

    if (recentExpenses.length > 0) {
      items.push({ key: "recent-title", type: "section-title", title: t("payDate.recent") });
      recentExpenses.forEach((recent, i) => {
        items.push({
          key: `recent-${recent.key}`,
          type: "recent",
          expense: recent.expense,
          amount: recent.amount,
          isFirst: i === 0,
          isLast: i === recentExpenses.length - 1,
        });
      });
    }

    if (unassignedExpenses.length > 0) {
      items.push({ key: "available-title", type: "section-title", title: t("payDate.available") });
      unassignedExpenses.forEach((expense, i) => {
        items.push({
          key: `unassigned-${expense.id}`,
          type: "unassigned",
          expense,
          isFirst: i === 0,
          isLast: i === unassignedExpenses.length - 1,
        });
      });
    }

    items.push({ key: "one-time-form", type: "one-time-form" });

    return items;
  }, [bills, recentExpenses, unassignedExpenses, t]);

  const listStyle = useMemo(
    () => ({ backgroundColor: colors.screenBackground }),
    [colors]
  );

  const summaryAction = useMemo(
    () => embedded && canMoveBill ? <MarkAllPaidButton payDate={payDate} sourceId={sourceId} embedded /> : undefined,
    [embedded, canMoveBill, payDate, sourceId]
  );

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      switch (item.type) {
        case "header":
          return (
            <PayDateSummary
              sourceName={incomeSource?.name ?? t("common.unknown")}
              payDate={payDate}
              payAmount={payAmount}
              totalAssigned={totalAssigned}
              remaining={remaining}
              canMoveBill={canMoveBill}
              onEditPayAmount={handleEditPayAmount}
              onMoveBill={handleMoveBill}
              action={summaryAction}
            />
          );
        case "one-time-form":
          return (
            <OneTimeExpenseForm payDate={payDate} sourceId={sourceId} onKeyboardOffsetChange={setFormKeyboardOffset} />
          );
        case "section-title":
          return <AppSectionHeader title={item.title} trailing={item.trailing} />;
        case "empty":
          return (
            <AppText variant="meta" style={styles.empty}>
              {t("payDate.emptyAssigned")}
            </AppText>
          );
        case "assigned":
        case "unassigned": {
          const isAssigned = item.type === "assigned";
          const entry = isAssigned ? assignedByKey.get(billKey(item.expense.id, item.dueDate)) : undefined;
          return (
            <PayDateExpenseRow
              expense={item.expense}
              payDate={payDate}
              dueDate={item.dueDate}
              amount={entry?.amount ?? item.expense.amount}
              isAssigned={isAssigned}
              isPaid={isAssigned && !!entry?.paid}
              isLinkedPreload={isAssigned && !entry}
              isFirst={item.isFirst}
              isLast={item.isLast}
              onTogglePaid={handleTogglePaid}
              onOpenLink={handleOpenLink}
              onAssign={handleAssign}
              onUnassign={handleUnassign}
              onEditAmount={handleEditAmount}
            />
          );
        }
        case "recent":
          return (
            <PayDateExpenseRow
              expense={item.expense}
              payDate={payDate}
              amount={item.amount ?? item.expense.amount}
              isAssigned={false}
              isPaid={false}
              isLinkedPreload={false}
              isFirst={item.isFirst}
              isLast={item.isLast}
              onTogglePaid={noop}
              onOpenLink={handleOpenRecentLink}
              onAssign={handleAddRecent}
              onUnassign={noop}
              onEditAmount={noop}
            />
          );
      }
    },
    [
      incomeSource,
      payDate,
      sourceId,
      payAmount,
      totalAssigned,
      remaining,
      canMoveBill,
      handleEditPayAmount,
      handleMoveBill,
      summaryAction,
      assignedByKey,
      handleAssign,
      handleUnassign,
      handleTogglePaid,
      handleOpenLink,
      handleEditAmount,
      handleAddRecent,
      handleOpenRecentLink,
      t,
    ]
  );

  useEffect(() => {
    const inBar = `${canMoveBill}${colors.primaryText}`;
    if (embedded || buttonInBar.current === inBar) return;
    buttonInBar.current = inBar;
    navigation.setOptions(markAllPaidHeaderOptions(payDate, sourceId, canMoveBill, colors.primaryText));
  }, [embedded, canMoveBill, colors.primaryText, navigation, payDate, sourceId]);

  return (
    <>
      <LayoutAnimationConfig skipEntering skipExiting={embedded}>
        <FlatList
          ref={listRef}
          data={listData}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          CellRendererComponent={AppAnimatedListCell}
          style={listStyle}
          contentContainerStyle={contentStyle}
          renderScrollComponent={renderScrollComponent}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
        />
      </LayoutAnimationConfig>
    </>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: MEASUREMENTS.spacing.gutter,
    paddingBottom: MEASUREMENTS.spacing.bottom,
  },
  empty: {
    paddingHorizontal: MEASUREMENTS.spacing.xs,
  },
});
