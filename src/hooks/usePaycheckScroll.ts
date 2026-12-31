import { useCallback, useMemo } from "react";
import type { FlatList, LayoutChangeEvent } from "react-native";
import { usePanGesture } from "react-native-gesture-handler";
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDecay,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { closeOpenSwipeRow } from "@/components/AppSwipeActions";
import { markFirstScreenDrawn } from "@/stores/launchStore";
import { CHART_STRIP_HEIGHT } from "@/components/paychecks/MonthBarChart";
import { MEASUREMENTS } from "@/constants/measurements";
import { FADE, TIMING } from "@/constants/motion";
import { paycheckTourPosition } from "@/utils/paycheckTour";
import type { PaycheckRow } from "@/components/paychecks/types";

/** Once collapsed, the header shows the month pills with room above them (clear of the bar's edge blur) and below */
export const COLLAPSED_HEADER_HEIGHT =
  MEASUREMENTS.spacing.lg + CHART_STRIP_HEIGHT + MEASUREMENTS.spacing.base;
/** A scroll target: a row's key, or this for the top of the list */
export const LIST_TOP = "";
/** A row's top and bottom in the list's content, by row key */
export type RowLayouts = Record<string, readonly [number, number]>;

// Points short of a target offset that count as there
const SLACK = 0.5;
// A month counts as on top once its title is within this of the header's bottom edge
const MONTH_TOP_SLACK = 2;
// Points of rows under the pinned header over which its divider fades in
const DIVIDER_FADE = 8;
// The UI thread stays busy for a moment after the last rows report their layout (about 200 ms in a Debug
// build), so the swap's fade waits that out; the launch cover holds as long (LaunchAnimation's HOLD_MS)
const SWAP_SETTLE_MS = 300;
// A tapped scroll takes longer the farther it goes, up to the max
const GLIDE_MIN_MS = 300;
const GLIDE_MAX_MS = 600;
const GLIDE_MS_PER_PT = 0.05;
const GLIDE_EASING = Easing.inOut(Easing.cubic);
// A drag on the header moves the list once it goes this far vertically, and fails once it goes this far
// sideways first (the chart's months). Under UIKit's scroll threshold (about 10), so it is decided first.
const HEADER_DRAG_SLOP = 8;
// A header drag released slower than this (pt/s) stops where it is rather than coasting
const FLICK_MIN_VELOCITY = 50;

// The list's offset, or null before its first scroll event; without a large title the list starts at 0
function resolveY(scrollY: number, pinTop: number) {
  "worklet";
  if (scrollY !== -Infinity) return scrollY;
  return pinTop > 0 ? null : 0;
}

interface Options {
  rows: PaycheckRow[];
  /** The bottom of the navigation bar with its title collapsed; 0 where the list starts below the bar */
  pinTop: number;
  /** The month the chart shows before the list has reported a position */
  homeMonthIndex: number;
  /** The safe area's bottom, below the list's content, as far as a drag on the header may scroll */
  bottomInset: number;
}

/**
 * The Paychecks scroll model. Everything that moves with the list is derived on the UI thread from its
 * offset and the measured rows: the header's collapse and position, `topMonth` (the month
 * at the top; the chart's pill moves to it) and the hairline under the pinned pills. Scrolls the app starts
 * (a tapped month, Today, the opening position, the settle out of a half-collapsed header) are run from
 * a worklet too, so a drag takes over at once and the header follows them in the same frame.
 */
export function usePaycheckScroll({
  rows,
  pinTop,
  homeMonthIndex,
  bottomInset,
}: Options) {
  const list = useAnimatedRef<FlatList<PaycheckRow>>();
  // -Infinity until the list's first scroll event
  const scrollY = useSharedValue(-Infinity);
  // iOS reports the resting offset under the expanded large title as the first scroll event, when it applies
  // the navigation bar inset at mount. The large title's height is kept rather than that offset, since an
  // iPhone Duo's bar changes with the fold. A folded Duo still reports a passing -58 first, from a layout with
  // the large title on (HAU-629), so a session that starts without one (pinTop 0) learns no height (null).
  const titleHeight = useSharedValue<number | null | undefined>(undefined);
  const headerHeight = useSharedValue(0);
  const listHeight = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const rowLayouts = useSharedValue<RowLayouts>({});
  // The row the list is held at until it is dragged (the opening position): a row key, LIST_TOP, or none
  const anchor = useSharedValue<string | undefined>(undefined);
  // The list is unseen until it is at its opening position, from its first frame (Welcome is shown by `open`)
  const hidden = useSharedValue(true);
  // Welcome and the paychecks swap through a fade of the list's content (#216). 1 shows it.
  const swapFade = useSharedValue(1);
  // A scroll the app runs: its offset this frame, applied by the reaction below
  const gliding = useSharedValue(false);
  const glideY = useSharedValue(0);
  // The month a scroll the app runs is going to: the header's text names it and ignores the months it passes. -1 for none.
  const glideMonth = useSharedValue(-1);
  // The list's offset when a drag on the header took it over
  const dragFrom = useSharedValue(0);
  // The touch on the list became a drag: iOS settles the header when that drag and its momentum end
  const dragged = useSharedValue(false);

  const monthFirstKeys = useMemo(
    () => rows.filter((row) => row.monthStart).map((row) => row.paycheck.key),
    [rows],
  );
  const lastKey = rows.at(-1)?.paycheck.key;
  const firstKey = rows[0]?.paycheck.key;

  // For the worklets below, which are made once: React values reach them through shared values
  const pin = useDerivedValue(() => pinTop);
  const bottom = useDerivedValue(() => bottomInset);
  const firstRow = useDerivedValue(() => firstKey);
  const lastRow = useDerivedValue(() => lastKey);

  // The top of the list: above 0 by the bar and the large title, since 0 is the collapsed-title position
  const topY = useDerivedValue(() => {
    if (pinTop === 0) return 0;
    const height = titleHeight.value;
    return height === undefined ? null : -(pinTop + (height ?? 0));
  });

  const tourPosition = useDerivedValue(() =>
    hidden.value || swapFade.value < 1 || headerHeight.value <= 0
      ? null
      : paycheckTourPosition(resolveY(scrollY.value, pinTop), topY.value, gliding.value, SLACK),
  );

  const collapseDistance = useDerivedValue(() =>
    Math.max(0, headerHeight.value - COLLAPSED_HEADER_HEIGHT),
  );

  // 0 shows the whole header, 1 only the month pills: a function of the offset alone, so it comes out only at
  // the top of the list, as the large title does (HAU-854)
  const collapse = useDerivedValue(() => {
    const y = resolveY(scrollY.value, pinTop);
    const distance = collapseDistance.value;
    if (y === null || distance <= 0) return 0;
    return Math.min(1, Math.max(0, (y + pinTop) / distance));
  });

  // The header is drawn over the list where its content would put it, until its pills reach the bar
  const headerOffset = useDerivedValue(() => {
    const y = resolveY(scrollY.value, pinTop);
    return y === null ? 0 : Math.max(-y, pinTop - collapseDistance.value);
  });

  const monthTops = useDerivedValue(() =>
    monthFirstKeys.map((key) => rowLayouts.value[key]?.[0]),
  );

  // The month at the top: the last one whose title has reached the header's bottom edge
  const topMonth = useDerivedValue(() => {
    const y = resolveY(scrollY.value, pinTop);
    const tops = monthTops.value;
    if (y === null || tops.length === 0) return homeMonthIndex;
    const line =
      Math.max(headerHeight.value, y + pinTop + COLLAPSED_HEADER_HEIGHT) +
      MONTH_TOP_SLACK;
    let index = 0;
    while (index + 1 < tops.length && (tops[index + 1] ?? Infinity) <= line)
      index++;
    return index;
  });
  // Where the chart's selected pill is, as a fractional month: it only ever moves to a whole month, straight
  // from where it is, so it never rests between two or steps through the months a tapped scroll passes (#318)
  const monthProgress = useSharedValue(homeMonthIndex);

  // The worklets that run the list's scrolls, made once
  const motion = useMemo(() => {
    // Where the list rests with a row at the top of its month under the collapsed pills, or at its top
    const targetY = (key: string | undefined) => {
      "worklet";
      if (key === undefined) return null;
      if (key === LIST_TOP) return topY.value;
      const top = rowLayouts.value[key]?.[0];
      return top === undefined
        ? null
        : top - pin.value - COLLAPSED_HEADER_HEIGHT;
    };

    // The rows have been laid out under the header's spacer
    const laidOut = () => {
      "worklet";
      const key = firstRow.value;
      if (headerHeight.value <= 0) return key === undefined;
      const first = key === undefined ? undefined : rowLayouts.value[key]?.[0];
      return first === undefined || first >= headerHeight.value - SLACK;
    };

    // Every row is mounted and measured. The list mounts its rows in batches of ten, and each batch holds up
    // the UI thread: a fade started before the last one can be over before a frame of it is drawn (#363)
    const allRows = () => {
      "worklet";
      const key = lastRow.value;
      return key === undefined || rowLayouts.value[key] !== undefined;
    };

    // Shows the list; swapped in from Welcome, the paychecks fade in after a beat. A layout during the beat
    // starts it again; a fade under way is left to run.
    const reveal = () => {
      "worklet";
      hidden.set(false);
      if (swapFade.value <= 0)
        swapFade.set(withDelay(SWAP_SETTLE_MS, withTiming(1, FADE), FADE.reduceMotion));
    };

    // Holds the list at its anchor while iOS or new layouts move it, and shows it once it is there
    const holdAnchor = () => {
      "worklet";
      if (anchor.value === undefined || gliding.value) return;
      const want = targetY(anchor.value);
      if (want === null) return;
      const y = resolveY(scrollY.value, pin.value);
      if (y === null || Math.abs(y - want) > SLACK) {
        scrollTo(list, 0, want, false);
        return;
      }
      // Swapped in from Welcome, the paychecks wait for every row, so their fade is drawn whole. The last
      // row's key reaches the UI thread after the first rows' layouts can, and the swap always has rows.
      if (laidOut() && (swapFade.value >= 1 || (lastRow.value !== undefined && allRows()))) reveal();
    };

    // A scroll to a row lands held there, as the opening position is. Under Reduce Motion the scroll is one
    // jump, and iOS moves the list again after it when the jump brings the large title out.
    const endGlide = (to: number, key?: string) => {
      "worklet";
      gliding.set(false);
      glideMonth.set(-1);
      scrollTo(list, 0, to, false);
      if (key !== undefined) anchor.set(key);
    };

    const glide = (to: number, month: number, key?: string) => {
      "worklet";
      const from = resolveY(scrollY.value, pin.value);
      if (from === null) return;
      gliding.set(true);
      glideMonth.set(month);
      glideY.set(from);
      const duration = Math.min(
        GLIDE_MAX_MS,
        GLIDE_MIN_MS + Math.abs(to - from) * GLIDE_MS_PER_PT,
      );
      // The pill goes to the tapped month alongside the list, landing with it
      if (month >= 0)
        monthProgress.set(
          withTiming(month, {
            duration,
            easing: GLIDE_EASING,
            reduceMotion: ReduceMotion.System,
          }),
        );
      glideY.set(
        withTiming(
          to,
          { duration, easing: GLIDE_EASING, reduceMotion: ReduceMotion.System },
          (finished) => {
            if (finished) endGlide(to, key);
          },
        ),
      );
    };

    const stop = () => {
      "worklet";
      anchor.set(undefined);
      hidden.set(false);
      if (gliding.value) cancelAnimation(glideY);
      gliding.set(false);
      glideMonth.set(-1);
    };

    // A list that comes to rest with the header part way scrolls to the nearer finished state (#196): the
    // whole header out under the collapsed title, or the pills under the bar
    const settle = () => {
      "worklet";
      const y = resolveY(scrollY.value, pin.value);
      const distance = collapseDistance.value;
      if (y === null || gliding.value || distance <= 0) return;
      const pastTitle = y + pin.value;
      if (pastTitle <= SLACK || pastTitle >= distance - SLACK) return;
      glide((pastTitle / distance >= 0.5 ? distance : 0) - pin.value, -1);
    };

    const openAt = (key: string, hide: boolean) => {
      "worklet";
      stop();
      hidden.set(hide);
      anchor.set(key);
      if (!hide) reveal();
      holdAnchor();
    };

    const glideTo = (key: string, month: number) => {
      "worklet";
      const to = targetY(key);
      if (to === null) return;
      stop();
      glide(to, month, key);
    };

    // A finger on the list stops a scroll the app is running, as it stops one the list is coasting through.
    // The list reports only a drag, which starts some points later, with the glide still moving under the finger.
    const touchBegin = () => {
      "worklet";
      dragged.set(false);
      if (gliding.value) stop();
    };

    // Lifted without a drag, there is no drag end to settle a header the stopped glide left part way
    const touchEnd = () => {
      "worklet";
      if (!dragged.value) settle();
    };

    // A drag on the header scrolls the list as one on the list would, without its rubber band: the offset
    // follows the finger between the top and the end, and a flick coasts with UIScrollView's deceleration
    const bounds = () => {
      "worklet";
      const lo = topY.value ?? 0;
      return [
        lo,
        Math.max(lo, contentHeight.value - listHeight.value + bottom.value),
      ] as const;
    };

    // A touch on the header stops a running scroll, as a touch on the list does
    const dragBegin = () => {
      "worklet";
      if (gliding.value) stop();
    };

    const dragStart = () => {
      "worklet";
      stop();
      scheduleOnRN(closeOpenSwipeRow);
      const y = resolveY(scrollY.value, pin.value);
      if (y === null) return;
      dragFrom.set(y);
      glideY.set(y);
      gliding.set(true);
    };

    const dragMove = (translationY: number) => {
      "worklet";
      if (!gliding.value) return;
      const [lo, hi] = bounds();
      // An offset already past a bound (iOS's own bounce) is not pulled back to it
      glideY.set(
        Math.min(
          Math.max(hi, dragFrom.value),
          Math.max(Math.min(lo, dragFrom.value), dragFrom.value - translationY),
        ),
      );
    };

    const dragEnd = (velocityY: number) => {
      "worklet";
      if (!gliding.value) return;
      if (Math.abs(velocityY) < FLICK_MIN_VELOCITY) {
        gliding.set(false);
        settle();
        return;
      }
      const [lo, hi] = bounds();
      glideY.set(
        withDecay(
          {
            velocity: -velocityY,
            clamp: [Math.min(lo, glideY.value), Math.max(hi, glideY.value)],
          },
          (finished) => {
            if (!finished) return;
            gliding.set(false);
            settle();
          },
        ),
      );
    };

    return {
      holdAnchor,
      settle,
      stop,
      openAt,
      glideTo,
      touchBegin,
      touchEnd,
      dragBegin,
      dragStart,
      dragMove,
      dragEnd,
    };
  }, [
    list,
    scrollY,
    pin,
    firstRow,
    lastRow,
    topY,
    collapseDistance,
    headerHeight,
    rowLayouts,
    anchor,
    hidden,
    swapFade,
    gliding,
    glideY,
    glideMonth,
    monthProgress,
    contentHeight,
    listHeight,
    bottom,
    dragFrom,
    dragged,
  ]);
  const {
    holdAnchor,
    settle,
    stop,
    openAt,
    glideTo,
    touchBegin,
    touchEnd,
    dragBegin,
    dragStart,
    dragMove,
    dragEnd,
  } = motion;

  // The header lies over the list rather than in it, so a vertical drag on its controls (chart, pills) is
  // handed to the list here; a sideways one fails it and scrolls the chart, and a tap stays a tap
  const headerPan = usePanGesture({
    activeOffsetY: [-HEADER_DRAG_SLOP, HEADER_DRAG_SLOP],
    failOffsetX: [-HEADER_DRAG_SLOP, HEADER_DRAG_SLOP],
    maxPointers: 1,
    onBegin: () => {
      "worklet";
      dragBegin();
    },
    onActivate: () => {
      "worklet";
      dragStart();
    },
    onUpdate: (event) => {
      "worklet";
      dragMove(event.translationY);
    },
    onDeactivate: (event) => {
      "worklet";
      dragEnd(event.velocityY);
    },
    onFinalize: () => {
      "worklet";
      settle();
    },
  });

  useAnimatedReaction(
    () => (gliding.value ? glideY.value : null),
    (y) => {
      if (y !== null) scrollTo(list, 0, y, false);
    },
  );

  // Outside a tapped scroll the pill moves to the month at the top; while the list is unseen or held at
  // its opening row it is put there
  useAnimatedReaction(
    () => (glideMonth.value >= 0 ? null : topMonth.value),
    (month, previous) => {
      if (month === null || month === previous) return;
      if (hidden.value || anchor.value !== undefined) monthProgress.set(month);
      else
        monthProgress.set(
          withTiming(month, { ...TIMING.move, reduceMotion: ReduceMotion.System }),
        );
    },
  );

  // Layouts that move the anchor's row move the list with it
  useAnimatedReaction(
    () => [anchor.value, rowLayouts.value, lastRow.value, headerHeight.value, topY.value],
    () => holdAnchor(),
  );

  // The launch cover fades once the first screen's list is shown with every row in it (Welcome has none).
  // The rows are read here, not through allRows: a reaction only runs again for values read in it.
  useAnimatedReaction(
    () => {
      const key = lastRow.value;
      return !hidden.value && (key === undefined || rowLayouts.value[key] !== undefined);
    },
    (drawn, was) => {
      if (drawn && !was) scheduleOnRN(markFirstScreenDrawn);
    },
  );

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      scrollY.set(y);
      if (titleHeight.value === undefined)
        titleHeight.set(pinTop > 0 ? -y - pinTop : null);
      holdAnchor();
    },
    onBeginDrag: () => {
      dragged.set(true);
      stop();
      scheduleOnRN(closeOpenSwipeRow);
    },
    onEndDrag: (event) => {
      // A drag that hands over to momentum settles when the momentum ends
      if (!event.velocity?.y) settle();
    },
    onMomentumEnd: () => {
      settle();
    },
  });

  /** Puts the list at a row (or LIST_TOP) without animation and holds it there until it is dragged */
  const open = useCallback(
    (key: string, hide: boolean) => scheduleOnUI(openAt, key, hide),
    [openAt],
  );
  /** An animated scroll to a row's month top under the pills (or LIST_TOP); `month` is the header's month meanwhile */
  const scrollToRow = useCallback(
    (key: string, month: number) => scheduleOnUI(glideTo, key, month),
    [glideTo],
  );
  /** A tap on the status bar scrolls to the top on its own */
  const handleScrollToTop = useCallback(() => scheduleOnUI(stop), [stop]);

  const handleTouchStart = useCallback(() => scheduleOnUI(touchBegin), [touchBegin]);
  const handleTouchEnd = useCallback(() => scheduleOnUI(touchEnd), [touchEnd]);

  const handleListLayout = useCallback(
    (event: LayoutChangeEvent) =>
      listHeight.set(event.nativeEvent.layout.height),
    [listHeight],
  );
  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => contentHeight.set(height),
    [contentHeight],
  );
  const handleHeaderLayout = useCallback(
    (event: LayoutChangeEvent) =>
      headerHeight.set(event.nativeEvent.layout.height),
    [headerHeight],
  );

  // The list's content starts with room for the whole header
  const spacerStyle = useAnimatedStyle(() => ({ height: headerHeight.value }));
  // Room after the last month so that it too can scroll up to the pinned pills, however few paychecks it has
  const tailStyle = useAnimatedStyle(() => {
    const lastTop = monthTops.value.at(-1);
    const lastBottom =
      lastKey === undefined ? undefined : rowLayouts.value[lastKey]?.[1];
    const lastMonthHeight =
      lastTop === undefined || lastBottom === undefined
        ? 0
        : Math.max(0, lastBottom - lastTop);
    return {
      height: Math.max(
        0,
        listHeight.value - pinTop - COLLAPSED_HEADER_HEIGHT - lastMonthHeight,
      ),
    };
  });
  const listHiddenStyle = useAnimatedStyle(() => ({
    opacity: hidden.value ? 0 : 1,
  }));
  const swapStyle = useAnimatedStyle(() => ({ opacity: swapFade.value }));
  const headerStyle = useAnimatedStyle(() => ({
    opacity:
      hidden.value ||
      resolveY(scrollY.value, pinTop) === null ||
      headerHeight.value <= 0
        ? 0
        : swapFade.value,
    transform: [{ translateY: headerOffset.value }],
  }));
  // The summary slides under the navigation bar as the chart collapses
  const summaryStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - collapse.value * 1.5),
  }));
  // A hairline under the pinned pills once rows pass under them, so they read as passing under, not cut off
  const dividerStyle = useAnimatedStyle(() => {
    const y = resolveY(scrollY.value, pinTop);
    const under = y === null ? 0 : y + pinTop - collapseDistance.value;
    return { opacity: Math.min(1, Math.max(0, under / DIVIDER_FADE)) };
  });

  return {
    list,
    scrollHandler,
    rowLayouts,
    headerHeight,
    collapse,
    topMonth,
    monthProgress,
    glideMonth,
    swapFade,
    open,
    scrollToRow,
    glideTo,
    tourPosition,
    handleScrollToTop,
    handleTouchStart,
    handleTouchEnd,
    handleListLayout,
    handleContentSizeChange,
    handleHeaderLayout,
    headerPan,
    spacerStyle,
    tailStyle,
    listHiddenStyle,
    swapStyle,
    headerStyle,
    summaryStyle,
    dividerStyle,
  };
}

export type PaycheckScroll = ReturnType<typeof usePaycheckScroll>;
