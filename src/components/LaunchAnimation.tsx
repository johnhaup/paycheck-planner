import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { SplashScreen } from "expo-router";
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path, Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

/**
 * The artwork of `assets/source/splash-icon.svg`, drawn at the size and on the colour the native
 * launch screen uses (`expo-splash-screen` in app.json), so the hand-over cannot be seen.
 */
const MARK_SIZE = 120;
const BACKGROUND = "#14171C";
const PAPER = "#F4F6F8";
const HEADER = "#26DE81";
const DOLLAR = "#1FC46F";
const MARK_VIEW_BOX = "182 167 660 660";
const HEADER_PATH = "M212 328a96 96 0 0 1 96-96h408a96 96 0 0 1 96 96v60h-600z";
/** The page below the header: the part that tears off, hinged on the header's lower edge */
const PAGE_VIEW_BOX = "212 388 600 424";
const PAGE_PATH = "M212 388h600v328a96 96 0 0 1-96 96h-408a96 96 0 0 1-96-96z";
const PAGE_FRAME = {
  top: (MARK_SIZE * 221) / 660,
  left: (MARK_SIZE * 30) / 660,
  width: (MARK_SIZE * 600) / 660,
  height: (MARK_SIZE * 424) / 660,
};
/** Helvetica Neue Bold "$" at 340 units, as an outline: Android has no Helvetica to draw the SVG's text with */
const DOLLAR_PATH =
  "M465.4 643.5H417.5Q420.9 683.6 442.3 704.4Q463.7 725.1 501.8 727.8V756.7H521.9V727.8Q547.4 726.1 563.7 717.6Q580 709.1 589.7 698.3Q599.4 687.4 603.1 676Q606.9 664.6 606.9 657.1Q606.9 648.6 605.7 637.7Q604.5 626.9 598 616Q591.6 605.1 578 595.1Q564.4 585 539.2 578.2Q534.4 576.9 530.2 575.9Q525.9 574.8 521.9 573.8V513.6Q533.4 513.6 541.6 523.2Q549.7 532.7 550.1 546.3H598.4Q597.3 528.6 590.9 515.7Q584.4 502.8 574.2 494.1Q564 485.4 550.6 480.5Q537.2 475.6 521.9 473.9V447.7H501.8V473.9Q486.5 474.9 472.2 479.8Q457.9 484.7 447.1 493.8Q436.2 502.8 429.6 516Q422.9 529.3 422.9 546.6Q422.9 563.6 428.7 575Q434.5 586.4 444.2 594Q453.9 601.7 466.1 606.3Q478.3 610.9 490.9 614.3Q494.3 615 497.2 615.8Q500.1 616.7 501.8 617.3V688.4Q486.2 685.3 475.6 674.1Q465.1 662.9 465.4 643.5ZM521.9 688.4V623.1Q541.9 628.6 550.2 635.2Q558.6 641.8 558.6 655.1Q558.6 663.2 555.2 669.2Q551.8 675.1 546.5 679.2Q541.2 683.3 534.6 685.5Q528 687.7 521.9 688.4ZM501.8 513.6V569.1Q485.5 565.3 478.3 559.2Q471.2 553.1 471.2 541.9Q471.2 534.7 473.8 529.5Q476.3 524.2 480.7 520.6Q485.1 517 490.6 515.3Q496 513.6 501.8 513.6Z";

/** While the app loads, the page's lower edge lifts and settles, so the mark is never still */
const IDLE_LIFT = 0.13;
const IDLE_MS = 420;
const TEAR_MS = 440;
/** The page turns up and over the header; past 90 degrees its blank back shows */
const TEAR_DEGREES = 165;
const FADE_DELAY_MS = 220;
const FADE_MS = 300;

/**
 * Covers the app with a copy of the launch screen, lets the native one go, then tears the top
 * page off the calendar and fades into the first screen. Under Reduce Motion it only fades.
 * `ready` is true once the first screen can be drawn.
 */
export function LaunchAnimation({ ready }: { ready: boolean }) {
  const reduceMotion = useReducedMotion();
  const tear = useSharedValue(0);
  const fade = useSharedValue(0);
  const [done, setDone] = useState(false);

  // The cover is the launch screen, so the native one can go as soon as the cover is drawn
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      SplashScreen.hideAsync();
      if (reduceMotion) return;
      const idle = { duration: IDLE_MS, easing: Easing.inOut(Easing.quad) };
      tear.value = withRepeat(withSequence(withTiming(IDLE_LIFT, idle), withTiming(0, idle)), -1);
    });
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, tear]);

  useEffect(() => {
    if (!ready) return;
    // One frame later, so the first screen is drawn under the cover before it starts to fade (#236)
    const frame = requestAnimationFrame(() => {
      if (!reduceMotion) {
        tear.value = withTiming(1, { duration: TEAR_MS, easing: Easing.inOut(Easing.quad) });
      }
      fade.value = withDelay(
        reduceMotion ? 0 : FADE_DELAY_MS,
        withTiming(1, { duration: FADE_MS, reduceMotion: ReduceMotion.Never }, () => {
          scheduleOnRN(setDone, true);
        }),
        ReduceMotion.Never
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, reduceMotion, tear, fade]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: 1 - fade.value }));
  const markStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(fade.value, [0, 1], [1, 1.12]) }],
  }));
  const pageStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tear.value, [0.6, 1], [1, 0], "clamp"),
    transform: [{ perspective: 320 }, { rotateX: `${tear.value * TEAR_DEGREES}deg` }],
  }));
  const pageFrontStyle = useAnimatedStyle(() => ({ opacity: tear.value * TEAR_DEGREES < 90 ? 1 : 0 }));

  if (done) return null;

  return (
    <Animated.View
      style={[styles.cover, coverStyle]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.mark, markStyle]}>
        <Svg width={MARK_SIZE} height={MARK_SIZE} viewBox={MARK_VIEW_BOX}>
          <Rect x={212} y={232} width={600} height={580} rx={96} fill={PAPER} />
          <Path d={DOLLAR_PATH} fill={DOLLAR} />
          <Path d={HEADER_PATH} fill={HEADER} />
          <Rect x={352} y={182} width={48} height={120} rx={24} fill={PAPER} />
          <Rect x={624} y={182} width={48} height={120} rx={24} fill={PAPER} />
        </Svg>
        <Animated.View style={[styles.page, pageStyle]}>
          <Svg width={PAGE_FRAME.width} height={PAGE_FRAME.height} viewBox={PAGE_VIEW_BOX}>
            <Path d={PAGE_PATH} fill={PAPER} />
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, pageFrontStyle]}>
            <Svg width={PAGE_FRAME.width} height={PAGE_FRAME.height} viewBox={PAGE_VIEW_BOX}>
              <Path d={DOLLAR_PATH} fill={DOLLAR} />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BACKGROUND,
  },
  mark: {
    width: MARK_SIZE,
    height: MARK_SIZE,
  },
  page: {
    position: "absolute",
    ...PAGE_FRAME,
    transformOrigin: "top",
  },
});
