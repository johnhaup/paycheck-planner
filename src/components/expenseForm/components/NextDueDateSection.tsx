import { useT } from "@/hooks/useLocale";
import { AppDatePicker } from "@/components/AppDatePicker";
import { FormSection } from "@/components/expenseForm/components/FormSection";

interface Props {
  value: Date;
  onChange: (date: Date) => void;
}

/** Every 2 weeks: the next due date; the bill is due every 14 days from it. */
export function NextDueDateSection({ value, onChange }: Props) {
  const t = useT();

  return (
    <FormSection label={t("expenses.form.nextDueDate")} hint={t("expenses.form.everyTwoWeeksHint")}>
      <AppDatePicker value={value} onChange={onChange} />
    </FormSection>
  );
}
