import { useCallback, useMemo, useRef, useState } from "react";
import type { GestureResponderEvent, StyleProp, ViewStyle } from "react-native";

/** A touch held this long lights the row; a tap shorter than this still shows it for 130 ms */
const PRESS_DELAY = 130;
/** A touch that moves this far is a scroll or a swipe, not a press: the row stays unlit */
const MOVE_SLOP = 10;

/**
 * Props for a React Native `Pressable` list row or card whose background takes `color` while
 * pressed, like a table cell (HAU-446), but only for a tap or a held press. As in UIKit, the
 * highlight waits `PRESS_DELAY`, and a touch that moves `MOVE_SLOP` before or after it shows
 * (a scroll or a swipe-to-delete starting) never lights the row or clears it at once. Waiting
 * for the list to cancel the press is not enough: inside a swipeable row the list takes the
 * touch late, and React Native keeps a press lit for at least 130 ms.
 */
export function useRowHighlight(style: StyleProp<ViewStyle>, color: string) {
  const [highlighted, setHighlighted] = useState(false);
  const origin = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = useCallback((event: GestureResponderEvent) => {
    origin.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
  }, []);

  const onPressMove = useCallback((event: GestureResponderEvent) => {
    const start = origin.current;
    if (
      start &&
      Math.hypot(event.nativeEvent.pageX - start.x, event.nativeEvent.pageY - start.y) > MOVE_SLOP
    ) {
      origin.current = null;
      setHighlighted(false);
    }
  }, []);

  const onPressIn = useCallback(() => {
    if (origin.current) setHighlighted(true);
  }, []);

  const onPressOut = useCallback(() => setHighlighted(false), []);

  const rowStyle = useMemo(
    () => (highlighted ? [style, { backgroundColor: color }] : style),
    [highlighted, style, color]
  );

  return {
    style: rowStyle,
    onTouchStart,
    onPressMove,
    onPressIn,
    onPressOut,
    unstable_pressDelay: PRESS_DELAY,
  };
}
