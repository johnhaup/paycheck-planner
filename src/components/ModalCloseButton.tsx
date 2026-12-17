import { useCallback } from "react";
import { Pressable } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { MEASUREMENTS } from "@/constants/measurements";
import { DIM_ON_PRESS } from "@/constants/press";

/** The X in a modal's header */
export function ModalCloseButton() {
  const router = useRouter();
  const colors = useColors();
  const t = useT();

  const handleClose = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <Pressable
      style={DIM_ON_PRESS}
      onPress={handleClose}
      hitSlop={MEASUREMENTS.hitSlop}
      accessibilityRole="button"
      accessibilityLabel={t("common.close")}
    >
      <Ionicons name="close" size={24} color={colors.textDefault} />
    </Pressable>
  );
}

export function renderModalCloseButton() {
  return <ModalCloseButton />;
}
