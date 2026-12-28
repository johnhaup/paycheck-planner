import { useCallback, useMemo, useRef, useState } from "react";
import { Keyboard, ScrollView, View, StyleSheet, type LayoutChangeEvent, type TextInputInstance } from "react-native";
import Animated from "react-native-reanimated";
import { useStore } from "@/store";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { AppFormSection } from "@/components/AppFormSection";
import { AppChip } from "@/components/AppChip";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { FADE_ENTERING, FADE_EXITING, LAYOUT_SPRING } from "@/constants/motion";
import {
  filterRecentByPayee,
  getRecentOneTimeExpenses,
  type RecentOneTimeExpense,
} from "@/utils/recentOneTimeExpenses";
import { toastError } from "@/utils/toastError";
import { hapticSuccess } from "@/utils/haptics";
import { parseAmount } from "@/utils/parseAmount";
import { amountDecimal, amountText, currencyDecimals } from "@/utils/money";

interface Props {
  payDate: string;
  sourceId: string;
  /**
   * The list's keyboard offset for the focused field: the space below it down to the card's end,
   * so the next field and the Add button sit above the keyboard with it. `undefined` when no field
   * is focused.
   */
  onKeyboardOffsetChange: (offset: number | undefined) => void;
}

type Field = "payee" | "amount";

export function OneTimeExpenseForm({ payDate, sourceId, onKeyboardOffsetChange }: Props) {
  const colors = useColors();
  const t = useT();
  const addExpense = useStore((s) => s.addExpense);
  const assignExpense = useStore((s) => s.assignExpense);
  const expenses = useStore((s) => s.expenses);
  const assignments = useStore((s) => s.assignments);
  const { format } = useMoneyFormat();
  const [visible, setVisible] = useState(false);
  const [payee, setPayee] = useState("");
  const [amount, setAmount] = useState("");
  const amountRef = useRef<TextInputInstance>(null);
  // Bottom edge of each field and the card's height, from layout (they change with text size)
  const fieldBottoms = useRef<Record<Field, number>>({ payee: 0, amount: 0 });
  // Top of the part below the suggestions (Amount and the buttons), which Amount's layout is relative to
  const lowerTop = useRef(0);
  const cardHeight = useRef(0);
  const focused = useRef<Field | undefined>(undefined);

  const reportOffset = useCallback(() => {
    const field = focused.current;
    if (!field) {
      onKeyboardOffsetChange(undefined);
      return;
    }
    const bottom = fieldBottoms.current[field] + (field === "amount" ? lowerTop.current : 0);
    onKeyboardOffsetChange(cardHeight.current - bottom + MEASUREMENTS.keyboardOffset);
  }, [onKeyboardOffsetChange]);

  const focusField = useCallback(
    (field: Field | undefined) => {
      focused.current = field;
      reportOffset();
    },
    [reportOffset]
  );

  const handleCardLayout = useCallback(
    (e: LayoutChangeEvent) => {
      cardHeight.current = e.nativeEvent.layout.height;
      reportOffset();
    },
    [reportOffset]
  );

  const fieldLayout = useCallback(
    (field: Field, e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout;
      fieldBottoms.current[field] = y + height;
      reportOffset();
    },
    [reportOffset]
  );

  const handlePayeeLayout = useCallback(
    (e: LayoutChangeEvent) => fieldLayout("payee", e),
    [fieldLayout]
  );
  const handleAmountLayout = useCallback(
    (e: LayoutChangeEvent) => fieldLayout("amount", e),
    [fieldLayout]
  );
  const handlePayeeFocus = useCallback(() => focusField("payee"), [focusField]);
  const handleAmountFocus = useCallback(() => focusField("amount"), [focusField]);
  const handleBlur = useCallback(() => focusField(undefined), [focusField]);
  const focusAmount = useCallback(() => amountRef.current?.focus(), []);

  const handleLowerLayout = useCallback(
    (e: LayoutChangeEvent) => {
      lowerTop.current = e.nativeEvent.layout.y;
      reportOffset();
    },
    [reportOffset]
  );

  // One-time expenses used before whose payee contains what is typed, as the Recent section orders them
  const suggestions = useMemo(
    () => filterRecentByPayee(getRecentOneTimeExpenses(expenses, assignments, sourceId, payDate), payee),
    [expenses, assignments, sourceId, payDate, payee]
  );

  // Fills the form and leaves the amount to change before Add; it adds nothing itself
  const handlePick = useCallback((recent: RecentOneTimeExpense) => {
    setPayee(recent.expense.payee);
    setAmount(amountText(recent.amount));
    amountRef.current?.focus();
  }, []);

  const handleShow = useCallback(() => {
    setVisible(true);
  }, []);

  const handleCancel = useCallback(() => {
    Keyboard.dismiss();
    setVisible(false);
    setPayee("");
    setAmount("");
    focusField(undefined);
  }, [focusField]);

  const handleAdd = useCallback(() => {
    if (!payee.trim()) {
      toastError(t("expenses.form.payeeRequired"));
      return;
    }
    const parsed = parseAmount(amount, currencyDecimals(), amountDecimal());
    if (isNaN(parsed) || parsed <= 0) {
      toastError(t("expenses.form.invalidAmount"));
      return;
    }
    const expenseId = addExpense({
      payee: payee.trim(),
      amount: parsed,
      isRecurring: false,
      dueDate: payDate,
    });
    assignExpense(expenseId, payDate, sourceId);
    hapticSuccess();
    handleCancel();
  }, [payee, amount, addExpense, assignExpense, payDate, sourceId, handleCancel, t]);

  const cardStyle = useMemo(
    () => [styles.card, { backgroundColor: colors.cardBackground }],
    [colors]
  );

  return (
    <Animated.View layout={LAYOUT_SPRING} collapsable={false}>
      {visible ? (
        <AppFormSection key="form" style={cardStyle} onLayout={handleCardLayout}>
          <AppText variant="section" style={styles.label}>{t("payDate.oneTime.title")}</AppText>
          <AppInput
            value={payee}
            onChangeText={setPayee}
            placeholder={t("payDate.oneTime.payee")}
            autoFocus
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={focusAmount}
            onFocus={handlePayeeFocus}
            onBlur={handleBlur}
            onLayout={handlePayeeLayout}
          />
          {suggestions.length > 0 && (
            <Animated.View entering={FADE_ENTERING} exiting={FADE_EXITING} style={styles.suggestions}>
              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.suggestionsContent}
              >
                {suggestions.map((recent) => (
                  <AppChip
                    key={recent.key}
                    label={`${recent.expense.payee} · ${format(recent.amount)}`}
                    value={recent}
                    selected={false}
                    onSelect={handlePick}
                  />
                ))}
              </ScrollView>
            </Animated.View>
          )}
          <Animated.View layout={LAYOUT_SPRING} onLayout={handleLowerLayout}>
            <AppInput
              ref={amountRef}
              onFocus={handleAmountFocus}
              onBlur={handleBlur}
              onLayout={handleAmountLayout}
              value={amount}
              onChangeText={setAmount}
              placeholder={t("payDate.oneTime.amount")}
              keyboardType="decimal-pad"
              style={styles.amountInput}
            />
            <View style={styles.actions}>
              <AppButton
                title={t("common.cancel")}
                variant="outline"
                onPress={handleCancel}
                style={styles.actionButton}
              />
              <AppButton title={t("common.add")} onPress={handleAdd} style={styles.actionButton} />
            </View>
          </Animated.View>
        </AppFormSection>
      ) : (
        <AppFormSection key="button">
          <AppButton
            title={t("payDate.oneTime.addButton")}
            variant="outline"
            onPress={handleShow}
            style={styles.showButton}
          />
        </AppFormSection>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  showButton: {
    marginTop: MEASUREMENTS.spacing.lg,
  },
  card: {
    borderRadius: MEASUREMENTS.radius.lg,
    padding: MEASUREMENTS.spacing.lg,
    marginTop: MEASUREMENTS.spacing.lg,
  },
  label: {
    marginBottom: MEASUREMENTS.spacing.md,
  },
  suggestions: {
    marginTop: MEASUREMENTS.spacing.md,
  },
  suggestionsContent: {
    gap: MEASUREMENTS.spacing.sm,
  },
  amountInput: {
    marginTop: MEASUREMENTS.spacing.md,
  },
  actions: {
    flexDirection: "row",
    gap: MEASUREMENTS.spacing.md,
    marginTop: MEASUREMENTS.spacing.lg,
  },
  actionButton: {
    flex: 1,
  },
});
