import { create } from "zustand";
import { crossFadeTheme } from "@/utils/themeTransition";

export type ThemeMode = "light" | "dark" | "system";

interface ThemeState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  autoMarkPaidOnLinkTap: boolean;
  setAutoMarkPaidOnLinkTap: (value: boolean) => void;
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
    autoMarkPaidOnLinkTap: false,
    setAutoMarkPaidOnLinkTap: (value) => set({ autoMarkPaidOnLinkTap: value }),
    hideCents: false,
    setHideCents: (value) => set({ hideCents: value }),
    showWhatsNew: true,
    setShowWhatsNew: (value) => set({ showWhatsNew: value }),
  })
);
