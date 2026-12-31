import { useState, useCallback, useMemo, useRef } from "react";
import { Platform, StyleSheet, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { startOfDay } from "date-fns";
import { useStore } from "@/store";
import { useGutters } from "@/hooks/useGutters";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { useProGate } from "@/hooks/useProGate";
import { useScrollKeptOnResize } from "@/hooks/useScrollKeptOnResize";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppButton } from "@/components/AppButton";
import { AppColumns } from "@/components/AppColumns";
import { DetailFields } from "@/components/expenseForm/components/DetailFields";
import { FormSection } from "@/components/expenseForm/components/FormSection";
import { HowOftenSection } from "@/components/expenseForm/components/HowOftenSection";
import { IconPicker } from "@/components/expenseForm/components/IconPicker";
import { LinkedSourceSection } from "@/components/expenseForm/components/LinkedSourceSection";
import { NextDueDateSection } from "@/components/expenseForm/components/NextDueDateSection";
import { PaycheckPicker, type PaycheckChoice } from "@/components/expenseForm/components/PaycheckPicker";
import { StartSection } from "@/components/expenseForm/components/StartSection";
import { TextField } from "@/components/expenseForm/components/TextField";
import { WhichPaycheckSection } from "@/components/expenseForm/components/WhichPaycheckSection";
import { useExpenseSchedule } from "@/components/expenseForm/useExpenseSchedule";
import type { ExpenseIcon } from "@/constants/expenseIcons";
import { askForReview, isSetUp } from "@/services/reviewPrompt";
import {
  checkExpenseForm,
  type ExpenseFormError,
  type ExpenseFormField,
  type ExpenseFormValues,
} from "@/utils/expenseForm";
import { hapticSuccess, hapticWarning } from "@/utils/haptics";
import { amountDecimal, amountText, currencyDecimals } from "@/utils/money";
import { formatPayDate, getNextTwoWeekDue, isEveryTwoWeeks } from "@/utils/payDates";
import { revealField } from "@/utils/revealField";
import { budgetSize, finishesSetup } from "@/utils/reviewPrompt";
import { withUndo } from "@/utils/undo";
import { getFlex } from "@/utils/paycheckAmounts";
import type { ExpenseFlex, ExpenseKind, LinkSchedule, PaycheckSlot } from "@/types";

interface Props {
  /** The expense to edit; a new one without it */
  id?: string;
}

export function ExpenseForm({ id }: Props) {
  const router = useRouter();
  const colors = useColors();
  const t = useT();
  const gutters = useGutters();
  const bottomPadding = useBottomPadding();
  // The header is see-through on iOS only, so only there does the form scroll under it (app/_layout.tsx)
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const keptScroll = useScrollKeptOnResize(scrollRef);
  const inputRefs = useRef<Partial<Record<ExpenseFormField, TextInputInstance | null>>>({});
  // The sheet takes taps while it animates out: a second one saved the same entry again (#504)
  const saved = useRef(false);
  const expenses = useStore((s) => s.expenses);
  const incomeSources = useStore((s) => s.incomeSources);
  const addExpense = useStore((s) => s.addExpense);
  const updateExpense = useStore((s) => s.updateExpense);
  const rescheduleExpense = useStore((s) => s.rescheduleExpense);
  const assignments = useStore((s) => s.assignments);
  const existing = useMemo(() => (id ? expenses.find((e) => e.id === id) : undefined), [id, expenses]);

  const [kind, setKind] = useState<ExpenseKind>(existing?.kind ?? "bill");
  const [values, setValues] = useState<ExpenseFormValues>(() => ({
    payee: existing?.payee ?? "",
    amount: existing && getFlex(existing) !== "remainder" ? amountText(existing.amount) : "",
    goal: existing?.goal ? amountText(existing.goal) : "",
    link: existing?.link ?? "",
    dueDay: existing?.dueDay ? String(existing.dueDay) : "",
  }));
  const [flex, setFlex] = useState<ExpenseFlex | undefined>(() => getFlex(existing));
  const [icon, setIcon] = useState<ExpenseIcon | undefined>(existing?.icon);
  const [selectedSourceId, setSelectedSourceId] = useState<string | undefined>(existing?.incomeSourceId);
  // A due-day bill saved before HAU-417 lost its schedule; it was monthly, so clearing the day keeps it monthly
  const [linkSchedule, setLinkSchedule] = useState<LinkSchedule>(
    existing?.linkSchedule ?? (existing?.dueDay !== undefined ? "monthly" : "every-paycheck")
  );
  const [paycheckSlot, setPaycheckSlot] = useState<PaycheckSlot>(existing?.paycheckOrdinal ?? 0);
  const [repeatStart, setRepeatStart] = useState<string | undefined>(existing?.repeatStart);
  // Every 2 weeks: the next due date; the bill is due every 14 days from it, in both directions
  const [twoWeekDue, setTwoWeekDue] = useState(() => {
    const today = startOfDay(new Date());
    return existing && isEveryTwoWeeks(existing) ? getNextTwoWeekDue(existing, today) : today;
  });
  const [paycheck, setPaycheck] = useState<PaycheckChoice | undefined>(() => {
    const assignment = existing ? assignments.find((a) => a.expenseId === existing.id) : undefined;
    return assignment ? { payDate: assignment.payDate, sourceId: assignment.employerId } : undefined;
  });
  // Errors sit under their field: a toast covered the sheet's title and close button (HAU-700)
  const [error, setError] = useState<ExpenseFormError | undefined>();

  const { locked: setAsideLocked, openPaywall } = useProGate(existing?.kind !== "set-aside");
  const {
    isOneTime, isSetAside, selectedSource, slotCount, effectiveSlot, canHaveDueDay, isTwoWeeks, hasDueDay,
    schedule, isMonthly, savedSchedule, keepsSlot, startOptions, effectiveStart,
  } = useExpenseSchedule({
    existing, kind, incomeSources, selectedSourceId, linkSchedule, paycheckSlot, repeatStart, dueDay: values.dueDay,
  });

  const handleInput = useCallback((field: ExpenseFormField, input: TextInputInstance | null) => {
    inputRefs.current[field] = input;
  }, []);

  const handleChangeField = useCallback((field: ExpenseFormField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setError((current) => (current?.field === field ? undefined : current));
  }, []);

  const handleChangeKind = useCallback(
    (value: ExpenseKind) => {
      if (value === "set-aside" && setAsideLocked) {
        openPaywall();
      } else {
        setKind(value);
      }
    },
    [setAsideLocked, openPaywall]
  );

  const handleSave = useCallback(() => {
    if (saved.current) return;
    const checked = checkExpenseForm(values, {
      isSetAside,
      noAmount: isSetAside && flex === "remainder",
      hasDueDay,
      decimals: currencyDecimals(),
      decimal: amountDecimal(),
    });
    if (!checked.ok) {
      hapticWarning();
      setError({ field: checked.field, message: t(checked.message) });
      // Focusing scrolls the field into view above the keyboard; a field that already has focus is asked for (#505)
      const input = inputRefs.current[checked.field];
      if (!input) return;
      if (!input.isFocused()) input.focus();
      else if (scrollRef.current) revealField(scrollRef.current, input, Platform.OS === "ios" ? headerHeight : 0);
      return;
    }

    saved.current = true;
    const data = {
      kind: isSetAside ? kind : undefined,
      payee: checked.payee,
      amount: checked.amount,
      link: checked.link,
      isRecurring: !isOneTime,
      incomeSourceId: selectedSourceId,
      // Every paycheck is written out under a due day: a due day with no schedule is a pre-HAU-417 bill
      linkSchedule:
        selectedSource && (hasDueDay || savedSchedule !== "every-paycheck") ? savedSchedule : undefined,
      paycheckOrdinal: keepsSlot ? effectiveSlot : undefined,
      repeatStart: isTwoWeeks ? formatPayDate(twoWeekDue) : (effectiveStart ?? (hasDueDay ? repeatStart : undefined)),
      dueDay: checked.dueDay,
      icon,
      goal: checked.goal,
      flex: isSetAside ? flex : undefined,
    };

    if (existing) {
      // Leaving every 2 weeks takes its rows off the paychecks, paid marks included: offer the way back
      if (isEveryTwoWeeks(existing) && !isTwoWeeks) {
        withUndo(t("toasts.scheduleChanged", { payee: data.payee }), () => updateExpense(existing.id, data));
      } else {
        updateExpense(existing.id, data);
      }
      if (isOneTime && paycheck) {
        rescheduleExpense(existing.id, paycheck.payDate, paycheck.sourceId);
      }
    } else {
      const before = budgetSize(useStore.getState());
      addExpense(data);
      if (finishesSetup(before, budgetSize(useStore.getState()))) askForReview("setup-finished", isSetUp);
    }
    hapticSuccess();
    router.back();
  }, [
    values, isSetAside, flex, hasDueDay, t, headerHeight, kind, isOneTime, selectedSourceId, selectedSource,
    savedSchedule, keepsSlot, effectiveSlot, isTwoWeeks, twoWeekDue, effectiveStart, repeatStart, icon,
    existing, paycheck, addExpense, updateExpense, rescheduleExpense, router,
  ]);

  const scrollStyle = useMemo(() => ({ backgroundColor: colors.modalBackground }), [colors]);
  const contentStyle = useMemo(() => [styles.content, gutters, bottomPadding], [gutters, bottomPadding]);
  const saveTitle = existing
    ? t(isSetAside ? "expenses.form.updateSetAside" : "expenses.form.updateButton")
    : t(isSetAside ? "expenses.form.addSetAside" : "expenses.form.addButton");

  const details = useMemo(
    () => (
      <DetailFields
        kind={kind}
        setAsideLocked={setAsideLocked}
        flex={flex}
        values={values}
        error={error}
        onChangeKind={handleChangeKind}
        onChangeFlex={setFlex}
        onChangeField={handleChangeField}
        onInput={handleInput}
      />
    ),
    [kind, setAsideLocked, flex, values, error, handleChangeKind, handleChangeField, handleInput]
  );

  const scheduling = useMemo(
    () => (
      <>
        <FormSection label={t("expenses.form.icon")}>
          <IconPicker letter={values.payee} value={icon} onChange={setIcon} />
        </FormSection>
        {isOneTime && incomeSources.length > 0 ? (
          <FormSection label={t("expenses.form.paycheck")} hint={t("expenses.form.moveHint")}>
            <PaycheckPicker value={paycheck} onChange={setPaycheck} />
          </FormSection>
        ) : null}
        {incomeSources.length > 0 && !isOneTime ? (
          <LinkedSourceSection incomeSources={incomeSources} value={selectedSourceId} onChange={setSelectedSourceId} />
        ) : null}
        {canHaveDueDay && !isTwoWeeks ? (
          <TextField
            key="due-day"
            field="dueDay"
            label={t("expenses.form.dueDay")}
            hint={t("expenses.form.dueDayHint")}
            value={values.dueDay}
            error={error}
            onChange={handleChangeField}
            onInput={handleInput}
            placeholder={t("expenses.form.dueDayPlaceholder")}
            keyboardType="number-pad"
            maxLength={2}
          />
        ) : null}
        {selectedSource && !isOneTime ? (
          <HowOftenSection
            value={schedule}
            canHaveDueDay={canHaveDueDay}
            hasDueDay={hasDueDay}
            slotCount={slotCount}
            onChange={setLinkSchedule}
          />
        ) : null}
        {isTwoWeeks ? <NextDueDateSection key="next-due-date" value={twoWeekDue} onChange={setTwoWeekDue} /> : null}
        {startOptions.length > 0 ? (
          <StartSection schedule={schedule} options={startOptions} value={effectiveStart} onChange={setRepeatStart} />
        ) : null}
        {selectedSource && isMonthly ? (
          <WhichPaycheckSection
            source={selectedSource}
            slotCount={slotCount}
            value={effectiveSlot}
            onChange={setPaycheckSlot}
          />
        ) : null}
        <FormSection>
          <AppButton title={saveTitle} onPress={handleSave} style={styles.saveButton} />
        </FormSection>
      </>
    ),
    [
      t, values, icon, isOneTime, incomeSources, paycheck, selectedSourceId, canHaveDueDay, isTwoWeeks, error,
      handleChangeField, handleInput, selectedSource, schedule, hasDueDay, slotCount, twoWeekDue, startOptions,
      effectiveStart, isMonthly, effectiveSlot, saveTitle, handleSave,
    ]
  );

  return (
    <KeyboardAwareScrollView
      ref={scrollRef}
      {...keptScroll}
      style={scrollStyle}
      contentContainerStyle={contentStyle}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      mode="layout"
      bottomOffset={MEASUREMENTS.keyboardOffset}
    >
      <LayoutAnimationConfig skipEntering>
        <AppColumns first={details} second={scheduling} />
      </LayoutAnimationConfig>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: MEASUREMENTS.spacing.gutter,
    paddingBottom: MEASUREMENTS.spacing.bottom,
  },
  saveButton: {
    marginTop: MEASUREMENTS.spacing.section,
  },
});
