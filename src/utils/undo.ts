import type { RefObject } from "react";
import type { HostInstance } from "react-native";
import { toast } from "@/utils/toast";
import { useStore } from "@/store";
import { t } from "@/localization/i18n";
import { hapticSuccess, hapticTap } from "@/utils/haptics";

/** How long the Undo toast stays (sonner-native's default, made explicit for `askForReview`). */
export const UNDO_TOAST_MS = 4000;

/**
 * Runs a budget change and shows a toast whose Undo puts the budget back as it was, then runs `undoMore`.
 * On iOS the toast takes the VoiceOver cursor; `returnFocus` is the control that gets it back afterwards.
 */
export function withUndo(
  message: string,
  change: () => void,
  undoMore?: () => void,
  returnFocus?: RefObject<HostInstance | null>
) {
  const { incomeSources, expenses, assignments, paycheckOverrides } = useStore.getState();
  change();
  hapticSuccess();
  const id = toast(
    message,
    {
      duration: UNDO_TOAST_MS,
      action: {
        label: t("common.undo"),
        onClick: () => {
          hapticTap();
          useStore.setState({ incomeSources, expenses, assignments, paycheckOverrides });
          undoMore?.();
          toast.dismiss(id);
        },
      },
    },
    returnFocus
  );
}
