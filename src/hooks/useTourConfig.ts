import { useMemo } from "react";
import type { TourLabels, TourTheme } from "@johnhaup/app-kit/tour";
import { FONT_FAMILY } from "@/constants/font";
import { MEASUREMENTS } from "@/constants/measurements";
import { useColors, useIsDark } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";

export function useTourTheme(): TourTheme {
  const colors = useColors();
  const isDark = useIsDark();
  return useMemo(
    () => ({
      dim: colors.tourDim,
      outline: isDark ? colors.primary : undefined,
      cardBorder: isDark ? colors.border : undefined,
      dimOpacity: 0.72,
      card: colors.cardBackgroundElevated,
      text: colors.textDefault,
      textSecondary: colors.textSecondary,
      accent: colors.primary,
      accentText: colors.onPrimary,
      fontFamily: FONT_FAMILY,
      radius: MEASUREMENTS.radius.card,
    }),
    [colors, isDark]
  );
}

export function useTourLabels(): TourLabels {
  const t = useT();
  return useMemo(
    () => ({
      start: t("tour.next"),
      next: t("tour.next"),
      skip: t("tour.skip"),
      done: t("common.done"),
      stepCount: (current: number, total: number) => t("tour.stepCount", { current, total }),
    }),
    [t]
  );
}
