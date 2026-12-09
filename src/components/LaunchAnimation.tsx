import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { SplashScreen } from "expo-router";
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { useLaunchStore } from "@/stores/launchStore";

/**
 * The artwork of `assets/source/splash-icon.svg`, drawn at the size and on the colour the native
 * launch screen uses (`expo-splash-screen` in app.json), so the hand-over cannot be seen.
 * The stub is 560 x 724 units, turned 15 degrees, centred in a square of 860.
 */
const MARK_SIZE = 120;
const UNIT = MARK_SIZE / 860;
const MARK_VIEW_BOX = "-150 -68 860 860";
const STUB_TURN = "rotate(-15 280 362)";
const BACKGROUND = "#14171C";
const PAPER = "#F4F6F8";
const GREEN = "#17B366";
const LINE = "#C9D3DA";
const TOTAL_LINE = "#8A97A3";
/** The amount at the end of each row and the total: what the animation pays, top to bottom */
const AMOUNTS = [
  { x: 380, y: 440, width: 120, height: 30, color: LINE },
  { x: 380, y: 514, width: 120, height: 30, color: LINE },
  { x: 330, y: 622, width: 170, height: 36, color: TOTAL_LINE },
];
const DOLLAR_BOX = { x: 190, y: 83, width: 167, height: 341 };
/** Arial Rounded MT Bold "$" at 300 units, as an outline: neither platform has the font */
const DOLLAR_PATH =
  "M289 133.6L289 149.5C299.5 150.5 308.4 152.7 315.9 155.9C323.4 159.1 329.9 164 335.4 170.6C339.8 175.5 343.2 180.7 345.6 185.9C348 191.2 349.2 196.1 349.2 200.4C349.2 205.3 347.4 209.6 343.9 213.1C340.3 216.7 336 218.5 330.9 218.5C321.3 218.5 315.1 213.3 312.3 202.9C309.1 190.7 301.3 182.6 289 178.6L289 239.6C301.1 242.9 310.8 245.9 317.9 248.6C325.1 251.4 331.5 255.3 337.2 260.5C343.3 265.9 347.9 272.3 351.2 279.8C354.5 287.2 356.1 295.4 356.1 304.3C356.1 315.4 353.5 325.9 348.3 335.6C343 345.3 335.3 353.2 325.2 359.4C315 365.5 303 369.2 289 370.4L289 406.8C289 412.6 288.4 416.8 287.3 419.4C286.2 422.1 283.7 423.4 279.9 423.4C276.4 423.4 273.9 422.3 272.5 420.2C271.1 418 270.4 414.7 270.4 410.2L270.4 370.7C259 369.4 249 366.7 240.4 362.6C231.9 358.5 224.8 353.4 219.1 347.3C213.3 341.2 209.1 334.8 206.4 328.3C203.7 321.7 202.3 315.2 202.3 308.8C202.3 304.2 204.1 299.9 207.8 296.2C211.4 292.4 216 290.5 221.5 290.5C225.9 290.5 229.6 291.6 232.6 293.6C235.6 295.7 237.7 298.5 238.9 302.3C241.5 310.3 243.8 316.4 245.8 320.6C247.7 324.9 250.7 328.8 254.7 332.3C258.6 335.8 263.9 338.5 270.4 340.3L270.4 272.2C257.3 268.6 246.4 264.6 237.6 260.1C228.8 255.7 221.7 249.4 216.2 241.2C210.7 233 208 222.4 208 209.5C208 192.7 213.3 179 224 168.2C234.7 157.5 250.2 151.2 270.4 149.5L270.4 133.9C270.4 125.7 273.5 121.6 279.6 121.6C285.9 121.6 289 125.6 289 133.6ZM270.4 234.1L270.4 178C262.2 180.5 255.8 183.7 251.2 187.7C246.6 191.7 244.3 197.8 244.3 205.9C244.3 213.6 246.5 219.4 250.8 223.4C255.1 227.3 261.6 230.9 270.4 234.1ZM289 277.6L289 341.8C298.9 339.9 306.5 335.9 311.9 329.9C317.2 324 319.9 317 319.9 309.1C319.9 300.6 317.3 294.1 312.1 289.4C306.9 284.8 299.2 280.9 289 277.6ZM190.9 83.1 ";

const START_MS = 200;
/** One amount starts every STEP_MS and takes PAY_MS to swell, turn green and settle */
const STEP_MS = 280;
const PAY_MS = 340;
const PAY_SCALE = 1.18;
/** After the last amount the dollar sign gives one bump */
const BUMP_AT_MS = START_MS + AMOUNTS.length * STEP_MS;
const BUMP_MS = 320;
const BUMP_SCALE = 1.12;
const PLAY_MS = BUMP_AT_MS + BUMP_MS;
/** The finished stub stays for a beat before the cover fades */
const HOLD_MS = 300;
const FADE_MS = 320;
/** If the list never reports drawn (another first screen, a stall), the cover fades anyway: it must never stay */
const DRAWN_WAIT_MS = 5000;

function box(shape: { x: number; y: number; width: number; height: number }) {
  return {
    left: shape.x * UNIT,
    top: shape.y * UNIT,
    width: shape.width * UNIT,
    height: shape.height * UNIT,
  };
}

function Amount({ index, clock }: { index: number; clock: SharedValue<number> }) {
  const amount = AMOUNTS[index];
  const start = START_MS + index * STEP_MS;
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(clock.value, [start, start + PAY_MS / 2], [amount.color, GREEN]),
    transform: [
      {
        scale: interpolate(
          clock.value,
          [start, start + PAY_MS / 2, start + PAY_MS],
          [1, PAY_SCALE, 1],
          "clamp"
        ),
      },
    ],
  }));
  return (
    <Animated.View
      style={[styles.part, box(amount), { borderRadius: (amount.height * UNIT) / 2 }, style]}
    />
  );
}

/**
 * Covers the app with a copy of the launch screen, lets the native one go, then pays the stub:
 * each amount swells and turns green, the total last, and the dollar sign gives one bump. It
 * starts when `ready` is true (the first screen can be drawn) and always plays to its end. Once the
 * first screen's list is mounted and measured as well (`firstScreenDrawn`; mounting it stalls the UI
 * thread, which would cut the fade, #363), it holds and fades into it. Under Reduce Motion it only
 * fades. `onDone` runs once it is gone.
 */
export function LaunchAnimation({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const reduceMotion = useReducedMotion();
  const clock = useSharedValue(0);
  const fade = useSharedValue(0);
  const [played, setPlayed] = useState(false);
  const [done, setDone] = useState(false);
  const finished = played || reduceMotion;
  const drawn = useLaunchStore((s) => s.firstScreenDrawn);
  const [waitedOut, setWaitedOut] = useState(false);
  const canFade = ready && finished && (drawn || waitedOut);

  // The cover is the launch screen, so the native one can go as soon as the cover is drawn
  useEffect(() => {
    const frame = requestAnimationFrame(() => SplashScreen.hideAsync());
    return () => cancelAnimationFrame(frame);
  }, []);

  // Played once the first screen is in place: mounting it holds up the UI thread, and an
  // animation started before that stops halfway
  useEffect(() => {
    if (!ready || reduceMotion) return;
    const frame = requestAnimationFrame(() => {
      clock.value = withTiming(PLAY_MS, { duration: PLAY_MS, easing: Easing.linear }, (ended) => {
        if (ended) scheduleOnRN(setPlayed, true);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, reduceMotion, clock]);

  useEffect(() => {
    if (!ready || !finished || drawn) return;
    const timer = setTimeout(() => setWaitedOut(true), DRAWN_WAIT_MS);
    return () => clearTimeout(timer);
  }, [ready, finished, drawn]);

  // The hold counts from the later of the finished stub and the drawn list
  useEffect(() => {
    if (!canFade) return;
    const frame = requestAnimationFrame(() => {
      fade.value = withDelay(
        reduceMotion ? 0 : HOLD_MS,
        withTiming(1, { duration: FADE_MS, reduceMotion: ReduceMotion.Never }, () => {
          scheduleOnRN(setDone, true);
        }),
        ReduceMotion.Never
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [canFade, reduceMotion, fade]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: 1 - fade.value }));
  const markStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(fade.value, [0, 1], [1, 1.08]) }],
  }));
  const dollarStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          clock.value,
          [BUMP_AT_MS, BUMP_AT_MS + BUMP_MS / 2, BUMP_AT_MS + BUMP_MS],
          [1, BUMP_SCALE, 1],
          "clamp"
        ),
      },
    ],
  }));

  useEffect(() => {
    if (done) onDone();
  }, [done, onDone]);

  if (done) return null;

  return (
    <Animated.View
      style={[styles.cover, coverStyle]}
      testID="launch-overlay"
      pointerEvents="none"
    >
      <Animated.View
        style={[styles.mark, markStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Svg width={MARK_SIZE} height={MARK_SIZE} viewBox={MARK_VIEW_BOX}>
          <G transform={STUB_TURN}>
            <Rect width={560} height={724} rx={56} fill={PAPER} />
            {[0, 1, 2, 3, 4, 5, 6].map((hole) => (
              <Circle key={hole} cx={64 + hole * 72} cy={58} r={17} fill={GREEN} opacity={0.35} />
            ))}
            <Rect x={60} y={440} width={213} height={30} rx={15} fill={LINE} />
            <Rect x={60} y={514} width={157} height={30} rx={15} fill={LINE} />
            <Rect x={60} y={582} width={440} height={6} rx={3} fill={LINE} opacity={0.7} />
            <Rect x={60} y={622} width={134} height={36} rx={18} fill={TOTAL_LINE} />
          </G>
        </Svg>
        <Animated.View style={styles.stub}>
          <Animated.View style={[styles.part, box(DOLLAR_BOX), dollarStyle]}>
            <Svg
              width={DOLLAR_BOX.width * UNIT}
              height={DOLLAR_BOX.height * UNIT}
              viewBox={`${DOLLAR_BOX.x} ${DOLLAR_BOX.y} ${DOLLAR_BOX.width} ${DOLLAR_BOX.height}`}
            >
              <Path d={DOLLAR_PATH} fill={GREEN} />
            </Svg>
          </Animated.View>
          {AMOUNTS.map((amount, index) => (
            <Amount key={amount.y} index={index} clock={clock} />
          ))}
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
  /** The stub's own box, turned like the drawing, so the moving parts are placed in its units */
  stub: {
    position: "absolute",
    left: (MARK_SIZE - 560 * UNIT) / 2,
    top: (MARK_SIZE - 724 * UNIT) / 2,
    width: 560 * UNIT,
    height: 724 * UNIT,
    transform: [{ rotate: "-15deg" }],
  },
  part: {
    position: "absolute",
  },
});
