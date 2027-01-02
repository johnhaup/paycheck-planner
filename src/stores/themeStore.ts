import { create } from "zustand";
import type { ThemeSchedule } from "@/utils/themeSchedule";
import { crossFadeTheme } from "@/utils/themeTransition";

export type ThemeMode = "light" | "dark" | "system" | "scheduled";

interface ThemeState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  themeSchedule: ThemeSchedule;
  setThemeSchedule: (schedule: ThemeSchedule) => void;
  autoMarkPaidOnLinkTap: boolean;
  setAutoMarkPaidOnLinkTap: (value: boolean) => void;
  askToMarkPaidAfterLink: boolean;
  setAskToMarkPaidAfterLink: (value: boolean) => void;
  hideCents: boolean;
  setHideCents: (value: boolean) => void;
  /** Settings › Show What's New after updates. This device only. */
  showWhatsNew: boolean;
  setShowWhatsNew: (value: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  (set) => ({
    themeMode: "dark",
    setThemeMode: (mode) => void crossFadeTheme(() => set({ themeMode: mode })),
    themeSchedule: { light: 7 * 60, dark: 19 * 60 },
    setThemeSchedule: (themeSchedule) => void crossFadeTheme(() => set({ themeSchedule })),
    autoMarkPaidOnLinkTap: false,
    setAutoMarkPaidOnLinkTap: (value) => set({ autoMarkPaidOnLinkTap: value }),
    askToMarkPaidAfterLink: true,
    setAskToMarkPaidAfterLink: (value) => set({ askToMarkPaidAfterLink: value }),
    hideCents: false,
    setHideCents: (value) => set({ hideCents: value }),
    showWhatsNew: true,
    setShowWhatsNew: (value) => set({ showWhatsNew: value }),
  })
);
