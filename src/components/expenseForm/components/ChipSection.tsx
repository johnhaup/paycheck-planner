import { View, StyleSheet } from "react-native";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppChip } from "@/components/AppChip";
import { FormSection } from "@/components/expenseForm/components/FormSection";

interface Props<T> {
  label: string;
  hint?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function ChipSection<T extends string | undefined>({ label, hint, options, value, onChange }: Props<T>) {
  return (
    <FormSection label={label} hint={hint}>
      <View style={styles.chipRow}>
        {options.map((option) => (
          <AppChip
            key={option.value ?? ""}
            label={option.label}
            value={option.value}
            selected={value === option.value}
            onSelect={onChange}
          />
        ))}
      </View>
    </FormSection>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: MEASUREMENTS.spacing.md,
  },
});
