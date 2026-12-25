import { useMemo } from "react";
import { useT } from "@/hooks/useLocale";
import { ChipSection } from "@/components/expenseForm/components/ChipSection";
import type { IncomeSource } from "@/types";

interface Props {
  incomeSources: IncomeSource[];
  value: string | undefined;
  onChange: (sourceId: string | undefined) => void;
}

export function LinkedSourceSection({ incomeSources, value, onChange }: Props) {
  const t = useT();

  const options = useMemo<{ value: string | undefined; label: string }[]>(
    () => [
      { value: undefined, label: t("common.none") },
      ...incomeSources.map((source) => ({ value: source.id, label: source.name })),
    ],
    [incomeSources, t]
  );

  return (
    <ChipSection
      label={t("expenses.form.linkedSource")}
      hint={t("expenses.form.linkedHint")}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
}
