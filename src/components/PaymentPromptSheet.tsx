import type { BottomSheetRef } from "@johnhaup/app-kit/sheet";
import { usePathname } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AmountSheet } from "@/components/AmountSheet";
import { useT } from "@/hooks/useLocale";
import { useProGate } from "@/hooks/useProGate";
import { useProStore } from "@/services/pro";
import { useStore } from "@/store";
import { usePaymentPromptStore, type PaymentPrompt } from "@/stores/paymentPromptStore";
import { hapticSuccess } from "@/utils/haptics";
import { amountDecimal, amountText, currencyDecimals } from "@/utils/money";
import { parseAmount } from "@/utils/parseAmount";
import { unpaidPayment } from "@/utils/paymentLink";
import { toastError } from "@/utils/toastError";

export function PaymentPromptSheet() {
  const prompt = usePaymentPromptStore((s) => s.prompt);
  const path = usePathname();
  return prompt && path !== "/paywall" ? <Question prompt={prompt} /> : null;
}

interface Props {
  prompt: PaymentPrompt;
}

function Question({ prompt }: Props) {
  const t = useT();
  const { locked, openPaywall } = useProGate();
  const sheetRef = useRef<BottomSheetRef>(null);
  const confirmed = useRef<number | undefined>(undefined);
  const [amount, setAmount] = useState(() => amountText(prompt.amount));

  const cancel = useCallback(() => sheetRef.current?.close(), []);
  const save = useCallback(() => {
    const parsed = locked ? prompt.amount : parseAmount(amount, currencyDecimals(), amountDecimal());
    if (!Number.isFinite(parsed) || parsed < 0) {
      toastError(t("expenses.form.invalidAmount"));
      return;
    }
    confirmed.current = parsed;
    sheetRef.current?.close();
  }, [amount, locked, prompt.amount, t]);

  const closed = useCallback(() => {
    usePaymentPromptStore.setState({ prompt: undefined });
    const state = useStore.getState();
    const value = confirmed.current;
    if (value === undefined || !unpaidPayment(state, prompt)) return;
    const editedAmount = useProStore.getState().isPro && value !== prompt.amount ? value : undefined;
    const { expenseId, dueDate, payDate, sourceId } = prompt;
    state.markPaid([{ expenseId, dueDate, editedAmount }], payDate, sourceId);
    hapticSuccess();
  }, [prompt]);

  return (
    <AmountSheet
      payment
      sheetRef={sheetRef}
      onClosed={closed}
      onCancel={cancel}
      title={t("paymentPrompt.title", { name: prompt.name })}
      subtitle={t("paymentPrompt.amount")}
      hint={t("paymentPrompt.hint")}
      amount={locked ? amountText(prompt.amount) : amount}
      onUnlock={locked ? openPaywall : undefined}
      onChangeAmount={setAmount}
      onSave={save}
    />
  );
}
