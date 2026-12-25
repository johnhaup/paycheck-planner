import { useMemo } from "react";
import { useT } from "@/hooks/useLocale";
import { AppSegmentedControl, type SegmentOption } from "@/components/AppSegmentedControl";
import { FormSection } from "@/components/expenseForm/components/FormSection";
import { getPaycheckSlotLabel, hasExtraPaychecks } from "@/utils/payDates";
import type { IncomeSource, PaycheckSlot } from "@/types";

interface Props {
  source: IncomeSource;
  /** Paychecks a month from the source */
  slotCount: number;
  value: PaycheckSlot;
  onChange: (slot: PaycheckSlot) => void;
}

export function WhichPaycheckSection({ source, slotCount, value, onChange }: Props) {
  const t = useT();

  const options = useMemo<SegmentOption<PaycheckSlot>[]>(() => {
    const slots: SegmentOption<PaycheckSlot>[] = Array.from({ length: slotCount }, (_, ordinal) => ({
      value: ordinal,
      label: getPaycheckSlotLabel(source, ordinal, true),
    }));
    if (hasExtraPaychecks(source)) {
      slots.push({ value: "last", label: getPaycheckSlotLabel(source, "last", true) });
    }
    return slots;
    // t changes with the language, which changes the slot labels
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, slotCount, t]);

  const hint = useMemo(() => {
    if (!hasExtraPaychecks(source)) return undefined;
    return value === "last" ? t("expenses.form.slotHintLast") : t("expenses.form.slotHintOrdinal");
  }, [source, value, t]);

  return (
    <FormSection label={t("expenses.form.whichPaycheck")} hint={hint}>
      <AppSegmentedControl options={options} value={value} onChange={onChange} />
    </FormSection>
  );
}
