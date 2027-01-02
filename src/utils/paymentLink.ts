import type { PaycheckRef } from "@/types";
import { billKey, getPaycheckBills, type BillRef } from "@/utils/paycheckBills";

export type PaymentTarget = PaycheckRef & BillRef;

export function shouldAskAfterLink(unpaid: boolean, ask: boolean, autoMark: boolean) {
  return unpaid && ask && !autoMark;
}

export function unpaidPayment(budget: Parameters<typeof getPaycheckBills>[0], target: PaymentTarget) {
  const { payDate, sourceId, expenseId, dueDate } = target;
  const { incomeSource, bills, assignedByKey, amounts } = getPaycheckBills(budget, payDate, sourceId);
  const key = billKey(expenseId, dueDate);
  const bill = bills.find((b) => b.key === key);
  const shown = amounts.get(key);
  if (!incomeSource || !bill || !shown || assignedByKey.get(key)?.paid) return;
  return { ...target, name: bill.expense.payee, amount: shown.amount };
}
