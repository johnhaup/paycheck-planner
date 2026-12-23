import { useEffect, type ReactNode } from "react";
import { FullWindowOverlay } from "react-native-screens";
import { resetToastOverlay, returnToastFocus, useToastOverlayStore } from "@/utils/toast";

interface Props {
  children: ReactNode;
}

/**
 * The iOS window the toasts are drawn in, above native modals, mounted while a toast is up. The default
 * overlay is always modal for VoiceOver: it took the cursor for every toast and left it on nothing
 * (paycheck-planner#491). This one is modal only for a toast with an action.
 */
export function ToastOverlay({ children }: Props) {
  const modal = useToastOverlayStore((s) => s.modal);

  useEffect(() => {
    if (!modal) returnToastFocus();
  }, [modal]);

  useEffect(() => resetToastOverlay, []);

  return <FullWindowOverlay unstable_accessibilityContainerViewIsModal={modal}>{children}</FullWindowOverlay>;
}
