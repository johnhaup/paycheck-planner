import { create } from "zustand";
import { useStore } from "@/store";
import { useThemeStore } from "@/stores/themeStore";
import { openPaymentLink } from "@/utils/links";
import { shouldAskAfterLink, unpaidPayment, type PaymentTarget } from "@/utils/paymentLink";

export type PaymentPrompt = NonNullable<ReturnType<typeof unpaidPayment>>;

export const usePaymentPromptStore = create<{ prompt?: PaymentPrompt }>()(() => ({}));

export function openBillLink(link: string, target: PaymentTarget) {
  const { askToMarkPaidAfterLink, autoMarkPaidOnLinkTap } = useThemeStore.getState();
  const bill = unpaidPayment(useStore.getState(), target);
  const ask = shouldAskAfterLink(!!bill, askToMarkPaidAfterLink, autoMarkPaidOnLinkTap);
  openPaymentLink(link, ask ? () => {
    const prompt = unpaidPayment(useStore.getState(), target);
    if (prompt) usePaymentPromptStore.setState({ prompt });
  } : undefined);
  if (bill && autoMarkPaidOnLinkTap) {
    useStore.getState().markPaid([target], target.payDate, target.sourceId);
  }
}
