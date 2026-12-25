import { useMemo } from "react";
import { useT } from "@/hooks/useLocale";
import { ChipSection } from "@/components/expenseForm/components/ChipSection";
import { getRepeatMonths } from "@/utils/payDates";
import type { LinkSchedule } from "@/types";

interface Props {
  /** The schedule in effect */
  value: LinkSchedule;
  canHaveDueDay: boolean;
  hasDueDay: boolean;
  /** Paychecks a month from the linked source */
  slotCount: number;
  onChange: (schedule: LinkSchedule) => void;
}

export function HowOftenSection({ value, canHaveDueDay, hasDueDay, slotCount, onChange }: Props) {
  const t = useT();

  const options = useMemo(() => {
    const all: { value: LinkSchedule; label: string }[] = [
      { value: "every-paycheck", label: t("expenses.form.everyPaycheck") },
      { value: "every-other-paycheck", label: t("expenses.form.everyOtherPaycheck") },
      { value: "every-2-weeks", label: t("expenses.form.everyTwoWeeks") },
      { value: "monthly", label: t("expenses.form.monthly") },
      { value: "quarterly", label: t("expenses.form.quarterly") },
      { value: "semiannual", label: t("expenses.form.semiannual") },
      { value: "yearly", label: t("expenses.form.yearly") },
    ];
    return all.filter((o) => {
      if (o.value === "every-2-weeks") return canHaveDueDay;
      if (hasDueDay) return getRepeatMonths(o.value) !== undefined;
      return slotCount > 1 || o.value !== "monthly";
    });
  }, [canHaveDueDay, hasDueDay, slotCount, t]);

  return <ChipSection label={t("expenses.form.howOften")} options={options} value={value} onChange={onChange} />;
}
