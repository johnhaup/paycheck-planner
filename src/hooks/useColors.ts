import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { AppState, useColorScheme } from "react-native";
import { useThemeStore, type ThemeMode } from "@/stores/themeStore";
import { DarkPalette, LightPalette, ThemeColors } from "@/constants/palette";
import { scheduledTheme, type ThemeSchedule } from "@/utils/themeSchedule";
import { crossFadeTheme } from "@/utils/themeTransition";

type EffectiveTheme = Exclude<ThemeMode, "scheduled">;
export const ThemeContext = createContext<EffectiveTheme>("dark");

// One foreground clock for the whole app. Recheck wall time on minute boundaries
// so a timezone or daylight-saving change cannot leave a stale deadline.
function subscribeToClock(schedule: ThemeSchedule, notify: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const read = () => scheduledTheme(schedule, new Date());
  let previous = read();
  function check() {
    const next = read();
    if (next !== previous) {
      previous = next;
      void crossFadeTheme(notify);
    }
    timer = setTimeout(check, 60_000 - Date.now() % 60_000);
  }
  check();
  const subscription = AppState.addEventListener("change", (state) => {
    clearTimeout(timer);
    if (state === "active") check();
  });
  return () => {
    clearTimeout(timer);
    subscription.remove();
  };
}

export function useEffectiveTheme(): EffectiveTheme {
  const mode = useThemeStore((s) => s.themeMode);
  const schedule = useThemeStore((s) => s.themeSchedule);
  const subscribe = useCallback(
    (notify: () => void) => mode === "scheduled" ? subscribeToClock(schedule, notify) : () => {},
    [mode, schedule]
  );
  return useSyncExternalStore(
    subscribe,
    () => mode === "scheduled" ? scheduledTheme(schedule, new Date()) : mode
  );
}

export function useColors(): ThemeColors {
  return useIsDark() ? DarkPalette : LightPalette;
}

export function useIsDark(): boolean {
  const mode = useContext(ThemeContext);
  const systemScheme = useColorScheme();
  return mode === "system" ? systemScheme !== "light" : mode === "dark";
}
