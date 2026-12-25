import { useT } from "@/hooks/useLocale";
import { ChipSection } from "@/components/expenseForm/components/ChipSection";
import type { LinkSchedule } from "@/types";

interface Props {
  schedule: LinkSchedule;
  /** The paychecks (every other paycheck) or months (every 3, 6 or 12 months) the repeat can start in */
  options: { value: string; label: string }[];
  value: string | undefined;
  onChange: (start: string | undefined) => void;
}

/** "Starting with" for every other paycheck, "First month" for a repeat by months. */
export function StartSection({ schedule, options, value, onChange }: Props) {
  const t = useT();

  return (
    <ChipSection
      label={t(schedule === "every-other-paycheck" ? "expenses.form.startingWith" : "expenses.form.firstMonth")}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
}
