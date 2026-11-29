import { useMemo } from "react";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { BACK_ICON_OPTIONS } from "@/constants/backIcon";
import { FONT_FAMILY } from "@/constants/font";

const TRANSPARENT_HEADER = { backgroundColor: "transparent" };
const HEADER_TITLE_STYLE = { fontFamily: FONT_FAMILY, fontWeight: "600" as const };
const HEADER_BACK_TITLE_STYLE = { fontFamily: FONT_FAMILY };
const HEADER_LARGE_TITLE_STYLE = { fontFamily: FONT_FAMILY, fontWeight: "700" as const };

/**
 * Pass `largeTitle` for the top-level tab screens (iOS collapsing large titles).
 * Those screens render their list as the root view so iOS can collapse the
 * title as it scrolls. On iOS 26+ that hides the large title behind an opaque
 * scroll-edge background, so the bar is see-through at rest (the screen color
 * shows through) and only paints its background once the title has collapsed.
 */
export function useStackScreenOptions(largeTitle = false) {
  const colors = useColors();
  const t = useT();

  return useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.screenBackground },
      headerTintColor: colors.textDefault,
      headerTitleStyle: HEADER_TITLE_STYLE,
      headerBackTitleStyle: HEADER_BACK_TITLE_STYLE,
      headerBackTitle: t("common.back"),
      ...BACK_ICON_OPTIONS,
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.screenBackground },
      ...(largeTitle
        ? {
            headerLargeTitle: true,
            headerLargeTitleStyle: HEADER_LARGE_TITLE_STYLE,
            headerLargeTitleShadowVisible: false,
            headerLargeStyle: TRANSPARENT_HEADER,
          }
        : {}),
    }),
    [colors, largeTitle, t]
  );
}
