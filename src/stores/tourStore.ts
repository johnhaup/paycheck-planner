import { create } from "zustand";

interface TourState {
  /** Saved per device (`tour.*` rows in `settings`, never synced) */
  paychecksSeen: boolean;
  settingsSeen: boolean;
  /** The launch animation is over; not saved */
  launchDone: boolean;
  finishPaychecks: () => void;
  finishSettings: () => void;
  /** Settings › Show tips again: Paychecks' tour runs when its list shows next, Settings' when it opens next */
  resetTours: () => void;
}

export const useTourStore = create<TourState>()((set) => ({
  paychecksSeen: false,
  settingsSeen: false,
  launchDone: false,
  finishPaychecks: () => set({ paychecksSeen: true }),
  finishSettings: () => set({ settingsSeen: true }),
  resetTours: () => set({ paychecksSeen: false, settingsSeen: false }),
}));
