import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import * as Notifications from "expo-notifications";

/**
 * Whether the user has turned notifications off for the app (asked and refused, or switched off in
 * the system settings). Read again whenever the app comes back to the front, so the row that opens the
 * system settings goes away once they are allowed there. `refresh` re-reads after a permission prompt.
 */
export function useNotificationsDenied() {
  const [denied, setDenied] = useState(false);

  const refresh = useCallback(() => {
    Notifications.getPermissionsAsync().then(
      (permissions) => setDenied(permissions.status === Notifications.PermissionStatus.DENIED),
      () => {}
    );
  }, []);

  useEffect(() => {
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  return { denied, refresh };
}
