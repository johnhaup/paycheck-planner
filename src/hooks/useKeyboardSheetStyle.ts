import { useMemo } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { keyboardSheetGap } from "@/utils/keyboardSheet";
import { useColors } from "@/hooks/useColors";
import { useSheetColumn } from "@/hooks/useSheetColumn";

export function useKeyboardSheetStyle() {
  const { height, width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const keyboard = useKeyboardState((state) => state.height);
  const colors = useColors();
  const column = useSheetColumn();

  const gap = keyboardSheetGap(Platform.OS === "android" && keyboard > 0, width, bottom);
  const maxHeight = height - top - keyboard - gap;

  return useMemo(
    () => ({ backgroundColor: colors.modalBackground, maxHeight, ...column }),
    [colors, maxHeight, column]
  );
}
