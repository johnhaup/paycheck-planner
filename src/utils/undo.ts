import { toast } from "sonner-native";
import { useStore } from "@/store";
import { t } from "@/localization/i18n";
import { hapticSuccess, hapticTap } from "@/utils/haptics";

/** How long the Undo toast stays (sonner-native's default, made explicit for `askForReview`). */
export const UNDO_TOAST_MS = 4000;

/** Runs a budget change and shows a toast whose Undo puts the budget back as it was, then runs `undoMore`. */
export function withUndo(message: string, change: () => void, undoMore?: () => void) {
  const { incomeSources, expenses, assignments, paycheckOverrides } = useStore.getState();
  change();
  hapticSuccess();
  const id = toast(message, {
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
  });
}
