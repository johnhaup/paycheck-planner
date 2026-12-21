import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigation } from "expo-router";
import {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { FADE, TIMING } from "@/constants/motion";

let active = 0;
const idleCallbacks = new Set<() => void>();

/**
 * Runs `callback` once no count is running. It looks on the next frame, so a count started by the
 * commit under way (a delete's total counting down) is waited for. The returned function cancels it.
 */
export function afterCounts(callback: () => void) {
  const frameId = requestAnimationFrame(() => {
    if (active) {
      idleCallbacks.add(callback);
    } else {
      callback();
    }
  });
  return () => {
    cancelAnimationFrame(frameId);
    idleCallbacks.delete(callback);
  };
}

function sameValues(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

// One UI clock per line. React only needs the resting values and whether to draw the count.
export function useCountUp(targets: readonly number[], fade = false) {
  const reduceMotion = useReducedMotion();
  // Subscribing each card to focus changes held up sheet dismissal (#203).
  const navigation = useNavigation();
  const [run, setRun] = useState({ targets, shown: targets, counting: false, fading: false });
  if (!sameValues(targets, run.targets)) {
    const focused = navigation.isFocused();
    const fading = focused && (reduceMotion || fade);
    setRun({ targets, shown: focused ? run.shown : targets, counting: focused && !fading, fading });
  }
  const { shown, counting, fading, targets: destination } = run;
  const previous = useRef(targets);
  const generation = useRef(0);
  const from = useSharedValue(targets);
  const to = useSharedValue(targets);
  const progress = useSharedValue(1);
  const opacity = useSharedValue(1);

  const settle = useCallback((id: number) => {
    if (generation.current !== id) return;
    setRun((current) => ({ ...current, shown: current.targets, counting: false, fading: false }));
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useLayoutEffect(() => {
    if (previous.current === destination) return;
    previous.current = destination;
    const id = ++generation.current;
    if (counting && destination.length === 2) {
      setTimeout(() => {
        console.log("BLOCK438", destination);
        const stop = performance.now() + 500;
        while (performance.now() < stop) {}
        console.log("RESUME438", destination);
      }, 55);
    }
    scheduleOnUI(() => {
      "worklet";
      const p = progress.get();
      const start = from.get();
      const end = to.get();
      opacity.set(1);
      if (!counting) {
        progress.set(1);
        from.set(destination);
        to.set(destination);
        if (fading) {
          opacity.set(withSequence(
            ReduceMotion.Never,
            withTiming(0, FADE, (finished) => {
              if (finished) scheduleOnRN(settle, id);
            }),
            withTiming(1, FADE)
          ));
        }
        return;
      }
      from.set(end.length === destination.length
        ? end.map((value, i) => start[i] + (value - start[i]) * p)
        : destination);
      to.set(destination);
      progress.set(0);
      progress.set(withTiming(1, TIMING.count, (finished) => {
        if (finished) scheduleOnRN(settle, id);
      }));
    });
  }, [destination, counting, fading, from, to, progress, opacity, settle]);

  useLayoutEffect(() => {
    if (!counting) return;
    active++;
    return () => {
      if (--active === 0) {
        for (const callback of idleCallbacks) callback();
        idleCallbacks.clear();
      }
    };
  }, [counting]);

  useEffect(() => () => {
    generation.current++;
    cancelAnimation(progress);
    cancelAnimation(opacity);
  }, [progress, opacity]);

  return { shown, counting, from, to, progress, style };
}
