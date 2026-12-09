import { useMemo } from "react";
import { Platform } from "react-native";
import { MEASUREMENTS } from "@/constants/measurements";
import { useColumns } from "@/hooks/useColumns";

/**
 * A style for a form sheet's container. An Android bottom sheet spans the window, so on a regular width
 * (an unfolded foldable, a tablet) its content stays in the first column, clear of the hinge. A max width,
 * not end padding: for a moment during a fold the sheet's native width and the window width JS sees
 * disagree, and a padding of half the old window crushes the content on the narrower sheet (#315).
 * iOS sheets are unchanged.
 */
export function useSheetColumn() {
  const columns = useColumns();

  return useMemo(
    () =>
      Platform.OS === "android" && columns
        ? { maxWidth: columns.startWidth + 2 * MEASUREMENTS.spacing.gutter }
        : undefined,
    [columns]
  );
}
