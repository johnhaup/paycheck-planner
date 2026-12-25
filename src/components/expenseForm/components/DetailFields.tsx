import { useMemo } from "react";
import type { TextInputInstance } from "react-native";
import { useT } from "@/hooks/useLocale";
import { AppSegmentedControl, type SegmentOption } from "@/components/AppSegmentedControl";
import { FormSection } from "@/components/expenseForm/components/FormSection";
import { TextField } from "@/components/expenseForm/components/TextField";
import type { ExpenseFormError, ExpenseFormField, ExpenseFormValues } from "@/utils/expenseForm";
import type { ExpenseKind } from "@/types";

interface Props {
  kind: ExpenseKind;
  /** Set-aside is Pro: the choice shows the badge and the form routes it to the paywall */
  setAsideLocked: boolean;
  values: ExpenseFormValues;
  error: ExpenseFormError | undefined;
  onChangeKind: (kind: ExpenseKind) => void;
  onChangeField: (field: ExpenseFormField, value: string) => void;
  onInput: (field: ExpenseFormField, input: TextInputInstance | null) => void;
}

/** Bill or set-aside, then its name, amount and goal (set-aside) or payment link (bill). */
export function DetailFields({ kind, setAsideLocked, values, error, onChangeKind, onChangeField, onInput }: Props) {
  const t = useT();

  const kindOptions = useMemo<SegmentOption<ExpenseKind>[]>(
    () => [
      { value: "bill", label: t("expenses.kind.bill") },
      { value: "set-aside", label: t("expenses.kind.setAside"), pro: setAsideLocked },
    ],
    [setAsideLocked, t]
  );
  const isSetAside = kind === "set-aside";

  return (
    <>
      <AppSegmentedControl options={kindOptions} value={kind} onChange={onChangeKind} />
      {isSetAside ? <FormSection hint={t("expenses.form.setAsideHint")} /> : null}
      <TextField
        field="payee"
        label={t(isSetAside ? "expenses.form.name" : "expenses.form.payee")}
        value={values.payee}
        error={error}
        onChange={onChangeField}
        onInput={onInput}
        placeholder={t(isSetAside ? "expenses.form.setAsidePlaceholder" : "expenses.form.payeePlaceholder")}
      />
      <TextField
        field="amount"
        label={t("expenses.form.amount")}
        value={values.amount}
        error={error}
        onChange={onChangeField}
        onInput={onInput}
        placeholder={t("expenses.form.amountPlaceholder")}
        keyboardType="decimal-pad"
      />
      {isSetAside ? (
        <TextField
          key="goal"
          field="goal"
          label={t("expenses.form.goal")}
          hint={t("expenses.form.goalHint")}
          value={values.goal}
          error={error}
          onChange={onChangeField}
          onInput={onInput}
          placeholder={t("expenses.form.goalPlaceholder")}
          keyboardType="decimal-pad"
        />
      ) : (
        <TextField
          key="link"
          field="link"
          label={t("expenses.form.link")}
          value={values.link}
          error={error}
          onChange={onChangeField}
          onInput={onInput}
          placeholder={t("expenses.form.linkPlaceholder")}
          keyboardType="url"
          autoCapitalize="none"
        />
      )}
    </>
  );
}
