import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import { useColumns } from "@/hooks/useColumns";
import { COLUMN_GAP } from "@/constants/layout";
import { LAYOUT_SPRING } from "@/constants/motion";

interface Props {
  first: ReactNode;
  second: ReactNode;
  /** The gutter the content inside the columns already has from its scroll view (see useColumns) */
  inner?: number;
}

/**
 * A modal's content in the two columns of a regular-width window (iPhone Duo or an Android book
 * foldable unfolded, tablets), split at the window's middle like the tabs, so no row, field or
 * button runs across the fold. On a compact window `second` simply follows `first`. Both shapes
 * are the same views with other styles, so a fold remounts nothing: typed text, the focused field
 * and the keyboard stay. Put it inside the scroll view's content, which already has the gutters.
 */
export function AppColumns({ first, second, inner }: Props) {
  const columns = useColumns(inner);
  return (
    <Animated.View style={columns ? styles.row : undefined}>
      <Animated.View style={columns ? { width: columns.startWidth } : undefined}>{first}</Animated.View>
      {/* Springs with the first column's height on a compact window, as the rows inside it do */}
      <Animated.View layout={columns ? undefined : LAYOUT_SPRING} style={columns ? { width: columns.endWidth } : undefined}>
        {second}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    columnGap: COLUMN_GAP,
  },
});
