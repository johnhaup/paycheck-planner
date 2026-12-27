import { formatPayDate, isLocalDate } from "@/utils/payDates";
import type { IncomeSource, PayFrequency } from "@/types";

export interface IncomeSourceForm {
  name: string;
  payAmount: number;
  frequency: PayFrequency;
  /** The form's First pay date; semi-monthly has no such field */
  firstPayDate: Date;
  semiMonthlyDays: [number, number];
  adjustToWorkday: boolean;
}

/**
 * What the income form saves. Semi-monthly has no First pay date field, so a new source starts
 * today and an edited one keeps the date it had: writing today on every save hid the source's
 * earlier paychecks, with their bills and paid marks (#421).
 */
export function incomeSourceData(
  form: IncomeSourceForm,
  existing: IncomeSource | undefined,
  today: Date
): Omit<IncomeSource, "id"> {
  const semiMonthly = form.frequency === "semi-monthly";
  return {
    name: form.name,
    payAmount: form.payAmount,
    payFrequency: form.frequency,
    firstPayDate: semiMonthly && isLocalDate(existing?.firstPayDate)
      ? existing.firstPayDate
      : formatPayDate(semiMonthly ? today : form.firstPayDate),
    semiMonthlyDays: semiMonthly ? form.semiMonthlyDays : undefined,
    adjustToWorkday: semiMonthly ? form.adjustToWorkday : undefined,
  };
}
