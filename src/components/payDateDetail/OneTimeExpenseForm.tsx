import { useCallback, useMemo, useRef, useState } from "react";
import { View, StyleSheet, type LayoutChangeEvent, type TextInputInstance } from "react-native";
import { useStore } from "@/store";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { AppFormSection } from "@/components/AppFormSection";
import { toastError } from "@/utils/toastError";
import { hapticSuccess } from "@/utils/haptics";
import { parseAmount } from "@/utils/parseAmount";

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
  const [visible, setVisible] = useState(false);
  const [payee, setPayee] = useState("");
  const [amount, setAmount] = useState("");
  const amountRef = useRef<TextInputInstance>(null);
  // Bottom edge of each field and the card's height, from layout (they change with text size)
  const fieldBottoms = useRef<Record<Field, number>>({ payee: 0, amount: 0 });
  const cardHeight = useRef(0);
  const focused = useRef<Field | undefined>(undefined);

  const reportOffset = useCallback(() => {
    const field = focused.current;
    onKeyboardOffsetChange(
      field ? cardHeight.current - fieldBottoms.current[field] + MEASUREMENTS.keyboardOffset : undefined
    );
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
    (field: Field) => (e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout;
      fieldBottoms.current[field] = y + height;
      reportOffset();
    },
    [reportOffset]
  );

  const handleShow = useCallback(() => {
    setVisible(true);
  }, []);

  const handleCancel = useCallback(() => {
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
    const parsed = parseAmount(amount);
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

  if (!visible) {
    return (
      <AppFormSection key="button">
        <AppButton
          title={t("payDate.oneTime.addButton")}
          variant="outline"
          onPress={handleShow}
          style={styles.showButton}
        />
      </AppFormSection>
    );
  }

  return (
    <AppFormSection key="form" style={cardStyle} onLayout={handleCardLayout}>
      <AppText variant="section" style={styles.label}>{t("payDate.oneTime.title")}</AppText>
      <AppInput
        value={payee}
        onChangeText={setPayee}
        placeholder={t("payDate.oneTime.payee")}
        autoFocus
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => amountRef.current?.focus()}
        onFocus={() => focusField("payee")}
        onBlur={() => focusField(undefined)}
        onLayout={fieldLayout("payee")}
      />
      <AppInput
        ref={amountRef}
        onFocus={() => focusField("amount")}
        onBlur={() => focusField(undefined)}
        onLayout={fieldLayout("amount")}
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
    </AppFormSection>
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
