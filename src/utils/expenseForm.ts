import type { TranslationKey } from "@/localization/i18n";
import { normalizeLink } from "@/utils/normalizeLink";
import { parseAmount } from "@/utils/parseAmount";

export type ExpenseFormField = "payee" | "amount" | "goal" | "link" | "dueDay";

export type ExpenseFormValues = Record<ExpenseFormField, string>;

export interface ExpenseFormError {
  field: ExpenseFormField;
  message: string;
}

interface Options {
  isSetAside: boolean;
  /** A set-aside that takes what is left has no amount: the field is hidden and it saves as 0 */
  noAmount?: boolean;
  /** The due day field is shown and filled in */
  hasDueDay: boolean;
  /** The currency's minor unit (2 for USD, 0 for JPY) */
  decimals: number;
  /** The locale's decimal separator */
  decimal: "." | ",";
}

export type ExpenseFormCheck =
  | { ok: false; field: ExpenseFormField; message: TranslationKey }
  | { ok: true; payee: string; amount: number; goal?: number; link?: string; dueDay?: number };

/** The typed fields as an expense's values, or the first field that refuses the save and why. */
export function checkExpenseForm(
  values: ExpenseFormValues,
  { isSetAside, noAmount, hasDueDay, decimals, decimal }: Options
): ExpenseFormCheck {
  const payee = values.payee.trim();
  if (!payee) {
    return {
      ok: false,
      field: "payee",
      message: isSetAside ? "expenses.form.nameRequired" : "expenses.form.payeeRequired",
    };
  }
  const amount = noAmount ? 0 : parseAmount(values.amount, decimals, decimal);
  if (!noAmount && (isNaN(amount) || amount <= 0)) {
    return { ok: false, field: "amount", message: "expenses.form.invalidAmount" };
  }
  const goal = isSetAside && values.goal.trim() ? parseAmount(values.goal, decimals, decimal) : undefined;
  if (goal !== undefined && (isNaN(goal) || goal <= 0)) {
    return { ok: false, field: "goal", message: "expenses.form.invalidGoal" };
  }
  const link = isSetAside ? undefined : normalizeLink(values.link);
  if (!isSetAside && values.link.trim() && !link) {
    return { ok: false, field: "link", message: "expenses.form.invalidLink" };
  }
  const dueDay = hasDueDay ? Number(values.dueDay.trim()) : undefined;
  if (dueDay !== undefined && !(Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 31)) {
    return { ok: false, field: "dueDay", message: "expenses.form.dueDayRange" };
  }
  return { ok: true, payee, amount, goal, link, dueDay };
}
