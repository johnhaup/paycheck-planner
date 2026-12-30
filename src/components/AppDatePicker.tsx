import { useCallback, useEffect, useMemo, useRef } from "react";
import { Keyboard, Pressable, StyleSheet, Platform, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import {
  DateTimePickerAndroid,
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useColors } from "@/hooks/useColors";
import { useDatePickerStore, type DatePickerMode } from "@/stores/datePickerStore";
import { useLocale } from "@/hooks/useLocale";
import { formatFullDate, formatTimeOfDay } from "@/utils/dates";
import { MEASUREMENTS } from "@/constants/measurements";
import { dimOnPress } from "@/constants/press";
import { AppText } from "@/components/AppText";

interface Props {
  value: Date;
  mode?: DatePickerMode;
  label?: string;
  onChange: (date: Date) => void;
}

export function AppDatePicker({ value, mode = "date", label, onChange }: Props) {
  const router = useRouter();
  const colors = useColors();
  const { localeTag } = useLocale();
  const setRequest = useDatePickerStore((s) => s.setRequest);

  // Android's date and time dialogs are laid out once: folding a foldable left the date dialog at its
  // unfolded size, its last weekday cut off. While one is open, a new window size reopens it (#298).
  const openDialog = useRef<number | null>(null);
  const dialogCount = useRef(0);
  const { width, height } = useWindowDimensions();

  const openAndroid = useCallback(() => {
    const dialog = ++dialogCount.current;
    openDialog.current = dialog;
    DateTimePickerAndroid.open({
      value,
      mode,
      onChange: (event: DateTimePickerEvent, selectedDate?: Date) => {
        // A dialog closed for a reopen answers "dismissed" too; only the open one counts
        if (openDialog.current !== dialog) return;
        openDialog.current = null;
        if (event.type === "set" && selectedDate) onChange(selectedDate);
      },
    });
  }, [value, mode, onChange]);
  const reopenAndroid = useRef(openAndroid);
  useEffect(() => {
    reopenAndroid.current = openAndroid;
  }, [openAndroid]);

  useEffect(() => {
    if (Platform.OS !== "android" || openDialog.current === null) return;
    openDialog.current = null;
    DateTimePickerAndroid.dismiss(mode).then(() => reopenAndroid.current());
  }, [width, height, mode]);

  const handlePress = useCallback(() => {
    // Blur the focused field before the sheet opens: iOS otherwise hands focus back to it when the
    // sheet closes and the keyboard springs up over the form's button.
    Keyboard.dismiss();
    if (Platform.OS === "android") {
      openAndroid();
      return;
    }
    setRequest({ value, mode, onChange });
    router.push("/date-picker");
  }, [value, mode, onChange, openAndroid, setRequest, router]);

  const displayValue = useMemo(
    () =>
      mode === "time"
        ? formatTimeOfDay(value.getHours(), value.getMinutes())
        : formatFullDate(value),
    // localeTag drives the Intl formatters
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [value, mode, localeTag]
  );

  const triggerStyle = useMemo(
    () =>
      dimOnPress([
        styles.trigger,
        {
          backgroundColor: colors.inputBackground,
          borderColor: colors.border,
        },
      ]),
    [colors]
  );

  return (
    <Pressable
      style={triggerStyle}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={label ? `${label}, ${displayValue}` : undefined}
    >
      <AppText variant="body">{displayValue}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    padding: MEASUREMENTS.spacing.base + 2,
    borderRadius: MEASUREMENTS.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
