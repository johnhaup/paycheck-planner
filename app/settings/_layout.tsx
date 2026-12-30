import { useMemo } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TourProvider } from "@johnhaup/app-kit/tour";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { useStackScreenOptions } from "@/hooks/useStackScreenOptions";
import { TOUR_MOTION, useTourTheme } from "@/hooks/useTourConfig";
import { AppAskProvider } from "@/components/AppAskProvider";
import { renderModalCloseButton } from "@/components/ModalCloseButton";

/**
 * Settings is a native modal, drawn above the root's tour provider, so its tour needs its own, over its
 * header, and so do its questions. The modal reads its own safe area: iPhone Duo centres it clear of the status column when unfolded.
 */
export default function SettingsLayout() {
  const colors = useColors();
  const t = useT();
  const screenOptions = useStackScreenOptions();
  const tourTheme = useTourTheme();

  const indexOptions = useMemo(
    () => ({
      title: t("screens.settings"),
      headerRight: renderModalCloseButton,
      // Android would add a back arrow next to the X (HAU-786)
      ...(Platform.OS === "android" ? { headerBackVisible: false } : null),
      headerStyle: { backgroundColor: colors.modalBackground },
      contentStyle: { backgroundColor: colors.modalBackground },
    }),
    [colors, t]
  );

  return (
    <SafeAreaProvider>
      <AppAskProvider>
        <TourProvider theme={tourTheme} motion={TOUR_MOTION}>
          <Stack screenOptions={screenOptions}>
            <Stack.Screen name="index" options={indexOptions} />
          </Stack>
        </TourProvider>
      </AppAskProvider>
    </SafeAreaProvider>
  );
}
