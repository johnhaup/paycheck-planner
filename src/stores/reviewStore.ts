import { create } from "zustand";
import type { ReviewPromptState } from "@/utils/reviewPrompt";

/** When the rating sheet was last asked for; kept on this phone (see `DEVICE_SETTINGS`). */
export const useReviewStore = create<ReviewPromptState>()(() => ({
  openDays: [],
  askedVersion: undefined,
  askedAt: undefined,
}));
