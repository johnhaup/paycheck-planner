import type { RefObject } from "react";
import { AccessibilityInfo, Platform, type HostInstance } from "react-native";
import { toast as sonnerToast } from "sonner-native";
import { create } from "zustand";

type Options = Parameters<typeof sonnerToast>[1];

const RETRIES = 2;
let unheard: { message: string; retries: number } | null = null;
let asker: RefObject<HostInstance | null> | undefined;

/**
 * Whether the iOS toast overlay (`ToastOverlay`) is modal for VoiceOver. A toast with an action is: the
 * cursor goes to it, so Undo is a flick away. A toast with only a message is not: the cursor stays where it
 * is and the message is spoken (paycheck-planner#491).
 */
export const useToastOverlayStore = create(() => ({ modal: false }));

// An action toast with a control to go back to starts leaving: show VoiceOver the screen again while the
// overlay is still there, so `returnToastFocus` reaches the control.
function handleActionToastLeaving() {
  if (asker) useToastOverlayStore.setState({ modal: false });
}

/** The overlay is not modal (any more): VoiceOver goes back to the control the action toast was shown for. */
export function returnToastFocus() {
  const control = asker?.current;
  asker = undefined;
  if (control) AccessibilityInfo.sendAccessibilityEvent(control, "focus");
}

/** The overlay has left. Still modal then, it tells VoiceOver itself, which picks a place for its cursor. */
export function resetToastOverlay() {
  asker = undefined;
  useToastOverlayStore.setState({ modal: false });
}

/** Android reads a toast from its live region; iOS has to be told. */
function say(message: string) {
  if (Platform.OS !== "ios") return;
  unheard = { message, retries: RETRIES };
  AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
}

// VoiceOver drops an announcement when its cursor moves while it speaks. Say it again.
if (Platform.OS === "ios") {
  AccessibilityInfo.addEventListener("announcementFinished", ({ announcement, success }) => {
    if (announcement !== unheard?.message) return;
    if (success || unheard.retries === 0) {
      unheard = null;
      return;
    }
    unheard.retries -= 1;
    AccessibilityInfo.announceForAccessibilityWithOptions(announcement, { queue: true });
  });
}

/**
 * sonner-native's toast, made to work with VoiceOver (see `useToastOverlayStore`). `returnFocus` is the control
 * that gets the cursor back when a toast with an action leaves; without one VoiceOver picks for itself.
 */
export const toast = Object.assign(
  (message: string, options?: Options, returnFocus?: RefObject<HostInstance | null>) => {
    if (!options?.action) {
      say(message);
      return sonnerToast(message, options);
    }
    asker = returnFocus;
    useToastOverlayStore.setState({ modal: true });
    return sonnerToast(message, {
      ...options,
      onDismiss: handleActionToastLeaving,
      onAutoClose: handleActionToastLeaving,
    });
  },
  {
    success(message: string) {
      say(message);
      return sonnerToast.success(message);
    },
    error(message: string) {
      say(message);
      return sonnerToast.error(message);
    },
    dismiss: sonnerToast.dismiss,
  }
);
