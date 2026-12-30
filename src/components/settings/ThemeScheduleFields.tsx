import { useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppText } from "@/components/AppText";
import { MEASUREMENTS } from "@/constants/measurements";
import { useAccessibilityTextSize } from "@/hooks/useAccessibilityTextSize";
import { useT } from "@/hooks/useLocale";
import { useThemeStore } from "@/stores/themeStore";
import { minuteOfDay } from "@/utils/themeSchedule";
import { toastError } from "@/utils/toastError";

export function ThemeScheduleFields() {
  const stacked = useAccessibilityTextSize();
  return (
    <View style={stacked ? styles.stack : styles.row}>
      <StartTime mode="light" />
      <StartTime mode="dark" />
    </View>
  );
}

function StartTime({ mode }: { mode: "light" | "dark" }) {
  const t = useT();
  const schedule = useThemeStore((s) => s.themeSchedule);
  const setSchedule = useThemeStore((s) => s.setThemeSchedule);
  const minutes = schedule[mode];
  const value = useMemo(() => new Date(2000, 0, 1, 0, minutes), [minutes]);
  const label = t(mode === "light" ? "settings.lightStart" : "settings.darkStart");
  const change = useCallback((date: Date) => {
    const next = { ...schedule, [mode]: minuteOfDay(date) };
    if (next.light === next.dark) {
      toastError(t("settings.differentTimes"));
      return;
    }
    setSchedule(next);
  }, [mode, schedule, setSchedule, t]);

  return (
    <View style={styles.field}>
      <AppText variant="meta">{label}</AppText>
      <AppDatePicker mode="time" label={label} value={value} onChange={change} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: MEASUREMENTS.spacing.base,
    marginTop: MEASUREMENTS.spacing.base,
  },
  stack: {
    gap: MEASUREMENTS.spacing.base,
    marginTop: MEASUREMENTS.spacing.base,
  },
  field: {
    flexGrow: 1,
    flexShrink: 1,
    justifyContent: "flex-end",
    gap: MEASUREMENTS.spacing.sm,
  },
});
