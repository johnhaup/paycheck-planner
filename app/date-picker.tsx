import { useCallback, useEffect, useState } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useColors, useIsDark } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { useDatePickerStore } from "@/stores/datePickerStore";
import { MEASUREMENTS } from "@/constants/measurements";
import { DIM_ON_PRESS } from "@/constants/press";
import { AppText } from "@/components/AppText";
import { hapticSelection } from "@/utils/haptics";

export default function DatePickerScreen() {
  const router = useRouter();
  const colors = useColors();
  const isDark = useIsDark();
  const t = useT();
  const request = useDatePickerStore((s) => s.request);
  const setRequest = useDatePickerStore((s) => s.setRequest);
  const [tempDate, setTempDate] = useState(() => request?.value ?? new Date());

  const handleChange = useCallback(
    (_event: DateTimePickerEvent, selectedDate?: Date) => {
      if (selectedDate) {
        setTempDate(selectedDate);
      }
    },
    [],
  );

  const handleCancel = useCallback(() => {
    router.back();
  }, [router]);

  const handleDone = useCallback(() => {
    hapticSelection();
    request?.onChange(tempDate);
    router.back();
  }, [request, tempDate, router]);

  useEffect(() => () => setRequest(undefined), [setRequest]);

  const mode = request?.mode ?? "date";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={DIM_ON_PRESS}
          onPress={handleCancel}
          hitSlop={MEASUREMENTS.hitSlop}
        >
          <AppText variant="body" color="textSecondary">
            {t("common.cancel")}
          </AppText>
        </Pressable>
        <AppText variant="bodyStrong">
          {mode === "time" ? t("common.selectTime") : t("common.selectDate")}
        </AppText>
        <Pressable
          style={DIM_ON_PRESS}
          onPress={handleDone}
          hitSlop={MEASUREMENTS.hitSlop}
        >
          <AppText variant="bodyStrong" color="primaryText">
            {t("common.done")}
          </AppText>
        </Pressable>
      </View>
      <View style={mode === "time" ? styles.timeClip : undefined}>
        <DateTimePicker
          value={tempDate}
          mode={mode}
          display={mode === "time" ? "spinner" : "inline"}
          onChange={handleChange}
          themeVariant={isDark ? "dark" : "light"}
          accentColor={colors.primary}
          style={mode === "time" ? styles.timePicker : styles.picker}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: MEASUREMENTS.spacing.xl,
    paddingBottom: MEASUREMENTS.spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: MEASUREMENTS.spacing.gutter,
    paddingBottom: MEASUREMENTS.spacing.base,
  },
  picker: {
    alignSelf: "center",
  },
  // The native wheel is 216 pt tall but draws about 170: clip the blank rows above and below it.
  timeClip: {
    height: 170,
    overflow: "hidden",
    justifyContent: "center",
  },
  timePicker: {
    alignSelf: "center",
  },
});
