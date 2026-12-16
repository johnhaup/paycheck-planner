import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";

/** A touch must stay this long before the row lights, as UIKit waits before highlighting a cell */
const PRESS_DELAY = 130;
/** A tap shorter than `PRESS_DELAY` still lights the row this long while its push or sheet opens */
const TAP_FLASH = 130;

/**
 * Props for a list row or card `Pressable` (React Native's or gesture-handler's) whose background
 * takes `color` while pressed, like a table cell (HAU-446), but only for a tap or a held press.
 * The press-in waits `PRESS_DELAY`, so a touch that becomes a scroll or a swipe-to-delete is
 * cancelled before the row ever lights. A cancel can still report press-in and press-out in the
 * same tick (gesture-handler's delayed press), which React batches into no change; a tap lights
 * the row from `onPress`, the one callback a cancel never fires.
 */
export function useRowHighlight(style: StyleProp<ViewStyle>, color: string, onPress: () => void) {
  const [highlighted, setHighlighted] = useState(false);
  const flash = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearFlash = useCallback(() => {
    if (flash.current) clearTimeout(flash.current);
    flash.current = null;
  }, []);
  useEffect(() => clearFlash, [clearFlash]);

  const onPressIn = useCallback(() => {
    clearFlash();
    setHighlighted(true);
  }, [clearFlash]);

  const onPressOut = useCallback(() => {
    if (!flash.current) setHighlighted(false);
  }, []);

  const handlePress = useCallback(() => {
    setHighlighted(true);
    clearFlash();
    flash.current = setTimeout(() => {
      flash.current = null;
      setHighlighted(false);
    }, TAP_FLASH);
    onPress();
  }, [clearFlash, onPress]);

  const rowStyle = useMemo(
    () => (highlighted ? [style, { backgroundColor: color }] : style),
    [highlighted, style, color]
  );

  return {
    style: rowStyle,
    onPressIn,
    onPressOut,
    onPress: handlePress,
    unstable_pressDelay: PRESS_DELAY,
  };
}
