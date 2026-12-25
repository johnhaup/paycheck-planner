import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppFormSection } from "@/components/AppFormSection";
import { AppText } from "@/components/AppText";

interface Props {
  label?: string;
  hint?: string;
  children?: ReactNode;
}

export function FormSection({ label, hint, children }: Props) {
  return (
    <AppFormSection>
      {label ? (
        <AppText variant="section" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      {children}
      {hint ? (
        <AppText variant="caption" style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </AppFormSection>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: MEASUREMENTS.spacing.sm + 2,
    marginTop: MEASUREMENTS.spacing.lg,
  },
  hint: {
    marginTop: MEASUREMENTS.spacing.sm + 2,
  },
});
