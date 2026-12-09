import { createContext, use, useCallback, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { type LayoutChangeEvent, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle, type SharedValue } from "react-native-reanimated";
import type { RowLayouts } from "@/hooks/usePaycheckScroll";
import type { PaycheckRow } from "@/components/paychecks/types";

/** Where the list's rows sit in its content, for the scroll model that follows the scroll position. */
export interface PaycheckCellLayouts {
  rowLayouts: SharedValue<RowLayouts>;
  /** The rows' opacity: Welcome and the paychecks swap through a fade (#216) */
  fade: AnimatedStyle<ViewStyle>;
}

/** What a list hands its `CellRendererComponent` */
interface Props {
  item: PaycheckRow;
  children: ReactNode;
  style: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
  onFocusCapture?: ViewProps["onFocusCapture"];
}

export const PaycheckCellLayoutsContext = createContext<PaycheckCellLayouts | undefined>(undefined);

/**
 * The Paychecks list's `CellRendererComponent`: React Native's own cell, which also records where each
 * row sits, by key. A row's own `onLayout` cannot, its position is relative to the cell; the cell's is
 * relative to the list's content. By key, not index: a cell that keeps its place keeps its record when
 * rows are added or removed elsewhere.
 */
export function PaycheckCell({ item, onLayout, onFocusCapture, style, children }: Props) {
  const layouts = use(PaycheckCellLayoutsContext);
  const { key } = item.paycheck;

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout?.(event);
      if (!layouts) return;
      const { y, height } = event.nativeEvent.layout;
      layouts.rowLayouts.modify((rows) => {
        "worklet";
        rows[key] = [y, y + height];
        return rows;
      });
    },
    [onLayout, layouts, key]
  );

  // A row that leaves the list leaves the record too: Erase all data then the sample data again must not
  // find the old rows measured (#363)
  useEffect(
    () => () =>
      layouts?.rowLayouts.modify((rows) => {
        "worklet";
        delete rows[key];
        return rows;
      }),
    [layouts, key]
  );

  const cellStyle = useMemo(() => [style, layouts?.fade], [style, layouts?.fade]);

  return (
    <Animated.View style={cellStyle} onFocusCapture={onFocusCapture} onLayout={handleLayout}>
      {children}
    </Animated.View>
  );
}
