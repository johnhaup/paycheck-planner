import { useCallback } from "react";
import type { TextInputInstance, TextInputProps } from "react-native";
import { AppInput } from "@/components/AppInput";
import { FormSection } from "@/components/expenseForm/components/FormSection";
import type { ExpenseFormError, ExpenseFormField } from "@/utils/expenseForm";

interface Props extends Pick<TextInputProps, "placeholder" | "keyboardType" | "autoCapitalize" | "maxLength"> {
  field: ExpenseFormField;
  label: string;
  value: string;
  /** The form's one error; shown here when it names this field */
  error: ExpenseFormError | undefined;
  hint?: string;
  onChange: (field: ExpenseFormField, value: string) => void;
  /** Hands the form this field's input, so a refused save can focus it */
  onInput: (field: ExpenseFormField, input: TextInputInstance | null) => void;
}

export function TextField({ field, label, value, error, hint, onChange, onInput, ...input }: Props) {
  const handleRef = useCallback(
    (el: TextInputInstance | null) => {
      onInput(field, el);
    },
    [onInput, field]
  );

  const handleChangeText = useCallback((text: string) => onChange(field, text), [onChange, field]);

  return (
    <FormSection label={label} hint={hint}>
      <AppInput
        ref={handleRef}
        value={value}
        onChangeText={handleChangeText}
        error={error?.field === field ? error.message : undefined}
        {...input}
      />
    </FormSection>
  );
}
