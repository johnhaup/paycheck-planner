import type { BottomSheetRef } from "@johnhaup/app-kit/sheet";
import { useCallback, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStore } from "@/store";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { useT } from "@/hooks/useLocale";
import { AmountSheet } from "@/components/AmountSheet";
import { InvalidLink } from "@/components/InvalidLink";
import { isLocalDate, parseLocalDate } from "@/utils/payDates";
import { formatShortDate } from "@/utils/dates";
import { toastError } from "@/utils/toastError";
import { hapticSuccess } from "@/utils/haptics";
import { useWriteOnClose } from "@/hooks/useWriteOnClose";
import { parseAmount } from "@/utils/parseAmount";
import { amountDecimal, amountText, currencyDecimals } from "@/utils/money";
import { usePaycheckBills } from "@/hooks/usePaycheckBills";
import { billKey } from "@/utils/paycheckBills";
import { getFlex } from "@/utils/paycheckAmounts";

export default function ExpenseAmountScreen() {
  const router = useRouter();
  const sheetRef = useRef<BottomSheetRef>(null);
  const { format: formatMoney } = useMoneyFormat();
  const t = useT();
  const { expenseId, payDate, sourceId, dueDate } = useLocalSearchParams<{
    expenseId: string;
    payDate: string;
    sourceId: string;
    /** Every-2-weeks bills: the occurrence whose amount this is */
    dueDate?: string;
  }>();
  const expense = useStore((s) => s.expenses.find((e) => e.id === expenseId));
  const hasSource = useStore((s) => s.incomeSources.some((e) => e.id === sourceId));
  const assignment = useStore((s) =>
    s.assignments.find((a) =>
      dueDate
        ? a.expenseId === expenseId && a.dueDate === dueDate
        : a.expenseId === expenseId && a.payDate === payDate && a.employerId === sourceId && a.dueDate === undefined
    )
  );
  const assignExpense = useStore((s) => s.assignExpense);
  const setAssignmentAmount = useStore((s) => s.setAssignmentAmount);
  const writeOnClose = useWriteOnClose();
  const { amounts } = usePaycheckBills(payDate, sourceId);
  // A set-aside that adjusts itself: the sheet opens on the amount it shows, and Save pins what is typed
  const adjusts = !!getFlex(expense);
  const [amount, setAmount] = useState(() =>
    amountText(assignment?.amount ?? amounts.get(billKey(expenseId, dueDate))?.amount ?? expense?.amount)
  );

  const handleClosed = useCallback(() => router.back(), [router]);
  const handleCancel = useCallback(() => sheetRef.current?.close(), []);

  const handleSave = useCallback(() => {
    const parsed = parseAmount(amount, currencyDecimals(), amountDecimal());
    if (isNaN(parsed) || parsed < 0) {
      toastError(t("expenses.form.invalidAmount"));
      return;
    }
    // Linked bills have no assignment until something on this paycheck is changed
    writeOnClose(() => {
      const id = assignment?.id || assignExpense(expenseId, payDate, sourceId, dueDate);
      setAssignmentAmount(id, !adjusts && parsed === expense?.amount ? undefined : parsed);
    });
    hapticSuccess();
    sheetRef.current?.close();
  }, [amount, writeOnClose, assignment, assignExpense, expenseId, payDate, sourceId, dueDate, setAssignmentAmount, expense, adjusts, t]);

  const handleReset = useCallback(() => {
    if (assignment) {
      writeOnClose(() => setAssignmentAmount(assignment.id, undefined));
    }
    hapticSuccess();
    sheetRef.current?.close();
  }, [writeOnClose, assignment, setAssignmentAmount]);

  // An amount stored by marking it set aside is money already saved, not a typed one to undo
  const isCustom = assignment?.amount !== undefined && !assignment.amountStored;

  // Nothing in the app opens this sheet without a bill on a paycheck: a link from outside is ignored (#523)
  if (!expense || !hasSource || !isLocalDate(payDate) || (dueDate !== undefined && !isLocalDate(dueDate))) {
    return <InvalidLink />;
  }

  return (
    <AmountSheet
      sheetRef={sheetRef}
      onClosed={handleClosed}
      onCancel={handleCancel}
      title={expense.payee}
      subtitle={t("amountSheet.subtitle", { date: formatShortDate(parseLocalDate(payDate)) })}
      hint={adjusts ? t("amountSheet.flexHint") : t("amountSheet.hint", { amount: formatMoney(expense.amount) })}
      amount={amount}
      onChangeAmount={setAmount}
      onSave={handleSave}
      resetTitle={isCustom ? t("amountSheet.useDefault") : undefined}
      onReset={handleReset}
    />
  );
}
