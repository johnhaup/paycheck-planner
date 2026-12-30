// Local wall-clock minutes since midnight, independent of the date and UTC offset.
export interface ThemeSchedule {
  light: number;
  dark: number;
}

export function minuteOfDay(time: Date) {
  return time.getHours() * 60 + time.getMinutes();
}

export function scheduledTheme({ light, dark }: ThemeSchedule, now: Date) {
  const minute = minuteOfDay(now);
  const isLight = light < dark
    ? minute >= light && minute < dark
    : minute >= light || minute < dark;
  return isLight ? "light" : "dark";
}
