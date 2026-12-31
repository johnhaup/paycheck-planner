import { useMemo } from "react";
import type { TextInputInstance } from "react-native";
import { useT } from "@/hooks/useLocale";
import { AppSegmentedControl, type SegmentOption } from "@/components/AppSegmentedControl";
import { ChipSection } from "@/components/expenseForm/components/ChipSection";
import { FormSection } from "@/components/expenseForm/components/FormSection";
import { TextField } from "@/components/expenseForm/components/TextField";
import type { ExpenseFormError, ExpenseFormField, ExpenseFormValues } from "@/utils/expenseForm";
import type { ExpenseFlex, ExpenseKind } from "@/types";

interface Props {
  kind: ExpenseKind;
  /** Set-aside is Pro: the choice shows the badge and the form routes it to the paywall */
  setAsideLocked: boolean;
  /** Set-asides: how the amount follows each paycheck; undefined stays the same */
  flex: ExpenseFlex | undefined;
  values: ExpenseFormValues;
  error: ExpenseFormError | undefined;
  onChangeKind: (kind: ExpenseKind) => void;
  onChangeFlex: (flex: ExpenseFlex | undefined) => void;
  onChangeField: (field: ExpenseFormField, value: string) => void;
  onInput: (field: ExpenseFormField, input: TextInputInstance | null) => void;
}

/**
 * Bill or set-aside, then its name, how a set-aside follows the paycheck, amount (none for one that
 * takes what is left) and goal (set-aside) or payment link (bill).
 */
export function DetailFields({
  kind,
  setAsideLocked,
  flex,
  values,
  error,
  onChangeKind,
  onChangeFlex,
  onChangeField,
  onInput,
}: Props) {
  const t = useT();

  const kindOptions = useMemo<SegmentOption<ExpenseKind>[]>(
    () => [
      { value: "bill", label: t("expenses.kind.bill") },
      { value: "set-aside", label: t("expenses.kind.setAside"), pro: setAsideLocked },
    ],
    [setAsideLocked, t]
  );
  const flexOptions = useMemo<{ value: ExpenseFlex | undefined; label: string }[]>(
    () => [
      { value: undefined, label: t("expenses.flex.fixed") },
      { value: "shrink", label: t("expenses.flex.shrink") },
      { value: "absorb", label: t("expenses.flex.absorb") },
      { value: "remainder", label: t("expenses.flex.remainder") },
    ],
    [t]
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
      {isSetAside ? (
        <ChipSection
          label={t("expenses.flex.label")}
          hint={t(`expenses.flex.${flex ?? "fixed"}Hint`)}
          options={flexOptions}
          value={flex}
          onChange={onChangeFlex}
        />
      ) : null}
      {isSetAside && flex === "remainder" ? null : (
        <TextField
          key="amount"
          field="amount"
          label={t("expenses.form.amount")}
          value={values.amount}
          error={error}
          onChange={onChangeField}
          onInput={onInput}
          placeholder={t("expenses.form.amountPlaceholder")}
          keyboardType="decimal-pad"
        />
      )}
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
