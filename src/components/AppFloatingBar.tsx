import { useCallback, useMemo, useState, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";
import { MEASUREMENTS } from "@/constants/measurements";
import { LAYOUT_SPRING } from "@/constants/motion";

const FADE_HEIGHT = 32;
/** Room left between the last row and the top of the bar's fade */
const CLEARANCE = MEASUREMENTS.spacing.md;

/**
 * The measured size of an `AppFloatingBar`, handed to the list it floats over: give `onLayout` to the bar,
 * `contentPadding` to the list's content and `scrollIndicatorInsets` to the list.
 */
export function useFloatingBar() {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
  }, []);

  return useMemo(
    () => ({
      ...size,
      onLayout,
      contentPadding: { paddingBottom: size.height + CLEARANCE },
      scrollIndicatorInsets: { bottom: size.height },
    }),
    [size, onLayout]
  );
}

interface Props {
  children: ReactNode;
  onLayout: (event: LayoutChangeEvent) => void;
  /** Where the bar sits; by default across the whole bottom of its parent */
  style?: StyleProp<ViewStyle>;
  /** Padding around the controls: the gutters and what the bottom edge needs */
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Controls pinned at the foot of a scrolling modal or sheet (the brain's principles, "Pinned bottom
 * controls float over the scroll"). Drawn over the list, never under it: the rows scroll behind a fade
 * of the modal surface, clear at the top and solid behind the controls. The fade takes no touches. The
 * bar springs to a new height, growing upward, when its controls change.
 */
export function AppFloatingBar({ children, onLayout, style, contentStyle }: Props) {
  const colors = useColors();

  const fadeStyle = useMemo(
    () => [
      styles.fade,
      {
        experimental_backgroundImage: `linear-gradient(180deg, ${colors.modalBackgroundClear}, ${colors.modalBackground})`,
      },
    ],
    [colors]
  );
  const barStyle = useMemo(() => [styles.bar, style], [style]);
  const bodyStyle = useMemo(
    () => [{ backgroundColor: colors.modalBackground }, contentStyle],
    [colors, contentStyle]
  );

  return (
    <Animated.View
      style={barStyle}
      onLayout={onLayout}
      pointerEvents="box-none"
      layout={LAYOUT_SPRING}
    >
      <View style={fadeStyle} pointerEvents="none" />
      <View style={bodyStyle}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  fade: {
    height: FADE_HEIGHT,
  },
});
