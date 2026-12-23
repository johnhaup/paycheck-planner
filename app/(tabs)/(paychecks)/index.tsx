import { type ComponentRef, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, I18nManager, View, Platform, StyleSheet } from "react-native";
import Animated, { measure, useAnimatedRef, useAnimatedReaction, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaFrame, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useSegments } from "expo-router";
import { startOfDay } from "date-fns";
import { toast } from "@/utils/toast";
import { Tour, type StepRect, type TourStep } from "@johnhaup/app-kit/tour";
import { useStore } from "@/store";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/hooks/useLocale";
import { usePaycheckCardRenderer } from "@/hooks/usePaycheckCardRenderer";
import { useFocusedStore } from "@/hooks/useFocusedStore";
import { useValueAfterCounts } from "@/hooks/useValueAfterCounts";
import { useGutters } from "@/hooks/useGutters";
import { useColumns } from "@/hooks/useColumns";
import { LIST_TOP, usePaycheckScroll } from "@/hooks/usePaycheckScroll";
import { usePaycheckSelectionStore } from "@/stores/paycheckSelectionStore";
import { useTourStore } from "@/stores/tourStore";
import { useTourLabels } from "@/hooks/useTourConfig";
import { hapticSelection, hapticSuccess } from "@/utils/haptics";
import { PayDateDetail } from "@/components/payDateDetail/PayDateDetail";
import { LARGE_TITLE_LIST_CONTENT } from "@/constants/direction";
import { MEASUREMENTS } from "@/constants/measurements";
import { PaychecksHeader } from "@/components/paychecks/PaychecksHeader";
import { PaychecksList } from "@/components/paychecks/PaychecksList";
import { Welcome } from "@/components/paychecks/Welcome";
import { buildMonthGroups, createPaycheckReuse, FULL_MONTHS_AHEAD, hasEarlierMonths, PAST_MONTHS } from "@/utils/paycheckMonths";
import { useProGate } from "@/hooks/useProGate";
import { welcomeOverlayTop, welcomeTransition } from "@/utils/welcomeTransition";
import { buildDemoData } from "@/utils/demoData";
import { DURATION, FADE } from "@/constants/motion";
import type { HeroAmountRef } from "@/components/AppHeroAmount";
import type { PaycheckRow } from "@/components/paychecks/types";
import type { IncomeSource } from "@/types";

// Collapsed portrait iPhone navigation bar; the app is portrait-only and iPhone-only
const NAV_BAR_HEIGHT = 44;
// Welcome fades out quickly so the tap answers at once
const SWAP_FADE_OUT = { duration: DURATION.press, reduceMotion: FADE.reduceMotion } as const;
const PAYCHECKS_TAB = "(paychecks)";
// Welcome stays on screen, dimmed, while the sample paychecks mount
const WELCOME_DIM = 0.4;
const NO_INCOME: IncomeSource[] = [];
// The sample-data toast stays this long; the tour starts once it has gone
const SAMPLE_TOAST_MS = 4000;
const TOAST_GONE_MS = SAMPLE_TOAST_MS + 400;
// The native tab bar and the gear cannot hold a ref: the tour lights a rectangle worked out from the window
const TAB_BAR_HEIGHT = Platform.OS === "android" ? 80 : 62;
// Android's gear button is 22 dp wide, 16 dp from the end: a 32 dp light centred on it (measured on the emulator)
const GEAR_SIZE = Platform.OS === "android" ? 32 : 44;
const GEAR_TOP = Platform.OS === "android" ? 12 : 0;
const GEAR_EDGE = 16;
const GEAR_END = Platform.OS === "android" ? 11 : GEAR_EDGE;
// iPhone Duo folded or unfolded on its side (no top inset): iOS moves the tab bar and the gear into the status column
// at the window's side, the tabs a pill this far from its bottom (measured on the iOS 27.1 simulator)
const COLUMN_TABS_HEIGHT = 174;
const COLUMN_TABS_BOTTOM = 18;
const COLUMN_TABS_WIDTH = 56;
const TAB_BAR_RECT: StepRect = ({ window, insets }) => {
  const column = statusColumn(window.width, insets);
  if (!column)
    return {
      x: 0,
      y: window.height - insets.bottom - TAB_BAR_HEIGHT,
      width: window.width,
      height: TAB_BAR_HEIGHT + insets.bottom,
    };
  return {
    x: column.x + (column.width - COLUMN_TABS_WIDTH) / 2,
    y: window.height - COLUMN_TABS_BOTTOM - COLUMN_TABS_HEIGHT,
    width: COLUMN_TABS_WIDTH,
    height: COLUMN_TABS_HEIGHT,
  };
};
// The gear is at the header's end: the right, or the left in a right-to-left language. In the status column its
// place depends on the status items above it, so the column above the tabs is lit. iPhone Duo unfolded upright puts
// the clock and status icons in the top bar after it: a 40 pt button this far from the window's right edge.
const UPRIGHT_GEAR = { end: 148, top: 28, size: 40 };
const gearRect =
  (twoColumns: boolean): StepRect =>
  ({ window, insets }) => {
    const column = statusColumn(window.width, insets);
    if (column) return { ...column, y: 0, height: window.height - COLUMN_TABS_BOTTOM - COLUMN_TABS_HEIGHT - GEAR_EDGE };
    if (twoColumns && Platform.OS === "ios")
      return {
        x: window.width - UPRIGHT_GEAR.end - UPRIGHT_GEAR.size,
        y: UPRIGHT_GEAR.top,
        width: UPRIGHT_GEAR.size,
        height: UPRIGHT_GEAR.size,
      };
    return {
      x: I18nManager.isRTL ? GEAR_END : window.width - GEAR_END - GEAR_SIZE,
      y: insets.top + GEAR_TOP,
      width: GEAR_SIZE,
      height: GEAR_SIZE,
    };
  };

function statusColumn(windowWidth: number, insets: { top: number; left: number; right: number }) {
  if (Platform.OS !== "ios" || insets.top > 0) return undefined;
  if (insets.right > 0) return { x: windowWidth - insets.right, width: insets.right };
  if (insets.left > 0) return { x: 0, width: insets.left };
  return undefined;
}

export default function PaychecksScreen() {
  const router = useRouter();
  const colors = useColors();
  const t = useT();
  const storeIncomeSources = useFocusedStore((s) => s.incomeSources);
  // Welcome leaves through a fade, however the first income source arrives (the sample data #216, the
  // income form #387): it dims first, and only then does the list get the income, so the paychecks
  // mount under the dimmed copy and fade in over it once every row is in (usePaycheckScroll).
  const storeHasIncome = storeIncomeSources.length > 0;
  const [welcomeShown, setWelcomeShown] = useState(!storeHasIncome);
  if (!welcomeShown && !storeHasIncome) setWelcomeShown(true);
  const welcomeLeaving = welcomeShown && storeHasIncome;
  const liveIncomeSources = welcomeLeaving ? NO_INCOME : storeIncomeSources;
  const liveExpenses = useFocusedStore((s) => s.expenses);
  const liveAssignments = useFocusedStore((s) => s.assignments);
  const livePaycheckOverrides = useFocusedStore((s) => s.paycheckOverrides);
  const live = useMemo(
    () => ({
      incomeSources: liveIncomeSources,
      expenses: liveExpenses,
      assignments: liveAssignments,
      paycheckOverrides: livePaycheckOverrides,
    }),
    [liveIncomeSources, liveExpenses, liveAssignments, livePaycheckOverrides]
  );
  // Twelve months of cards must not hold up the tap that changed them (#203). On screen, the list
  // renders the change in the background, so a sheet's Save starts its dismiss first. On a hidden
  // tab, mounting or unmounting a source's cards cannot be split up, so the list takes a change
  // made elsewhere (a delete, an Undo) once that screen's totals have counted.
  const { incomeSources, expenses, assignments, paycheckOverrides } = useDeferredValue(useValueAfterCounts(live));
  const [reusePaychecks] = useState(createPaycheckReuse);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useSafeAreaFrame();
  const hasIncome = incomeSources.length > 0;
  const { isPro } = useProGate();
  // Regular width (iPhone Duo unfolded): the list keeps to the first column and the picked paycheck is beside it
  const columns = useColumns();
  const picked = usePaycheckSelectionStore((s) => s.selected);
  const select = usePaycheckSelectionStore((s) => s.select);

  const months = useMemo(
    () =>
      reusePaychecks(
        buildMonthGroups(
          incomeSources,
          expenses,
          assignments,
          paycheckOverrides,
          new Date(),
          isPro ? FULL_MONTHS_AHEAD.pro : FULL_MONTHS_AHEAD.free,
          isPro ? PAST_MONTHS.pro : PAST_MONTHS.free
        )
      ),
    // t changes with the language, which changes the month labels
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [incomeSources, expenses, assignments, paycheckOverrides, isPro, t, reusePaychecks]
  );

  // One list through every month, oldest first
  const rows = useMemo(
    () =>
      months.flatMap((month, monthIndex) =>
        month.paychecks.map((paycheck, index): PaycheckRow => ({ paycheck, month, monthIndex, monthStart: index === 0 }))
      ),
    [months]
  );

  // Home is the paycheck nearest today: the next one, or today's. Never negative (HAU-905).
  const homeIndex = useMemo(() => {
    const today = startOfDay(new Date()).getTime();
    const index = rows.findIndex((row) => row.paycheck.date.getTime() >= today);
    return index < 0 ? Math.max(rows.length - 1, 0) : index;
  }, [rows]);
  const homeRow = rows[homeIndex];
  // The list opens on home under the collapsed pills; when home is in the first month it opens at the top
  // instead, the whole header out over it
  const homeTarget = homeRow && homeRow.monthIndex > 0 ? homeRow.paycheck.key : LIST_TOP;

  // The paycheck beside the list: the one tapped, or the current one until then and when it is gone
  const shownPaycheck = useMemo(() => {
    if (!columns) return undefined;
    const row =
      (picked && rows.find((r) => r.paycheck.payDate === picked.payDate && r.paycheck.sourceId === picked.sourceId)) ??
      homeRow;
    return row ? { payDate: row.paycheck.payDate, sourceId: row.paycheck.sourceId } : undefined;
  }, [columns, picked, rows, homeRow]);

  const handleSelectPaycheck = useCallback(
    (payDate: string, sourceId: string) => {
      hapticSelection();
      select(payDate, sourceId);
    },
    [select]
  );

  const renderPaycheck = usePaycheckCardRenderer(shownPaycheck, columns ? handleSelectPaycheck : undefined);

  // The list runs under the navigation bar so iOS can collapse the large title, so the header pins against
  // the collapsed bar's bottom edge. Android's toolbar is opaque and the list starts below it, and so does a
  // screen without a large title (no top inset: iPhone Duo folded or on its side; regular width: Duo
  // unfolded), so there the header pins against the list's own top edge (HAU-357, HAU-568).
  const pinTop = Platform.OS === "ios" && insets.top > 0 && !columns ? insets.top + NAV_BAR_HEIGHT : 0;
  const scroll = usePaycheckScroll({ rows, pinTop, homeMonthIndex: homeRow?.monthIndex ?? 0,
    bottomInset: insets.bottom,
  });
  const { list, open, swapFade } = scroll;

  const handleAddIncome = useCallback(() => {
    router.push("/income-form");
  }, [router]);

  const loadSample = useCallback(() => {
    useStore.setState({ ...buildDemoData(new Date()), paycheckOverrides: [] });
  }, []);
  // The Paychecks tour waits for the sample-data toast to leave
  const [toastUp, setToastUp] = useState(false);
  const handleTrySample = useCallback(() => {
    if (useStore.getState().incomeSources.length > 0) return;
    hapticSuccess();
    toast(t("toasts.sampleLoaded"), { duration: SAMPLE_TOAST_MS });
    setToastUp(true);
    loadSample();
  }, [t, loadSample]);
  useEffect(() => {
    if (!toastUp) return;
    const timer = setTimeout(() => setToastUp(false), TOAST_GONE_MS);
    return () => clearTimeout(timer);
  }, [toastUp]);
  // A copy of Welcome over the list, where Welcome was, while the first paychecks mount: null when none
  const welcomeRef = useAnimatedRef<ComponentRef<typeof View>>();
  const [swapTop, setSwapTop] = useState<number | null>(null);
  // Welcome dims at once and stays, dimmed, until the paychecks are mounted at their opening position;
  // then the two cross-fade. Mounting twelve months of cards stalls the UI thread, so the paychecks fade
  // in only once every row is in (usePaycheckScroll), or the fade is over before it is drawn (#363).
  const showIncome = useCallback(() => setWelcomeShown(false), []);
  useAnimatedReaction(
    () => welcomeTransition(welcomeLeaving, swapTop),
    (step, previous) => {
      if (step === previous || step === "idle") return;
      if (step === "measure") {
        const bounds = measure(welcomeRef);
        const listBounds = measure(list);
        if (bounds && listBounds) {
          // Wait for the positioned copy to commit before dimming the original.
          scheduleOnRN(setSwapTop, welcomeOverlayTop(bounds.pageY, listBounds.pageY));
          return;
        }
      }
      // Even an unavailable view or an interrupted fade must release the income.
      swapFade.set(withTiming(0, SWAP_FADE_OUT, () => scheduleOnRN(showIncome)));
    }
  );
  const welcomeHoldStyle = useAnimatedStyle(() => ({ opacity: WELCOME_DIM * (1 - swapFade.value) }));
  // A Welcome button that brings the first income removes itself and tells the screen reader nothing, so its
  // cursor stays where the button was (#494): once the budget is shown the cursor goes to the left-over amount.
  // Under the income form that waits for the form to close; income added from another tab leaves the cursor alone.
  const heroRef: HeroAmountRef = useRef(null);
  const focusOwed = useRef(false);
  const segments: string[] = useSegments();
  const tab = segments[0] === "(tabs)" ? segments[1] : undefined;
  const onTop = segments.length === 2 && tab === PAYCHECKS_TAB;
  const focusHero = useCallback(() => {
    if (tab && tab !== PAYCHECKS_TAB) focusOwed.current = false;
    if (!focusOwed.current || !onTop || !heroRef.current) return;
    focusOwed.current = false;
    AccessibilityInfo.sendAccessibilityEvent(heroRef.current, "focus");
  }, [tab, onTop]);
  const endSwap = useCallback(() => {
    setSwapTop(null);
    focusOwed.current = true;
    focusHero();
  }, [focusHero]);
  useEffect(() => focusHero(), [focusHero]);
  useAnimatedReaction(
    () => swapFade.value >= 1,
    (shown, was) => {
      if (shown && was === false) scheduleOnRN(endSwap);
    }
  );

  // The list stays mounted across Erase all data and keeps its scroll offset, so Welcome opens at the
  // top and every dataset on its current paycheck: at launch, when income returns, and when rows are
  // added before the current paycheck (Pro's earlier months), which moves everything after them.
  useEffect(() => {
    open(hasIncome ? homeTarget : LIST_TOP, hasIncome);
  }, [hasIncome, homeTarget, homeIndex, open]);

  // Coming back from another tab opens on the current paycheck again. Closing a sheet or the pay date
  // screen does not. The list goes home as the tab is left, unseen, so the tab comes back already there
  // (paycheck-planner-197).
  const lastTab = useRef(tab);
  useEffect(() => {
    if (!tab) return;
    if (tab !== PAYCHECKS_TAB && lastTab.current === PAYCHECKS_TAB) open(hasIncome ? homeTarget : LIST_TOP, false);
    lastTab.current = tab;
  }, [tab, open, hasIncome, homeTarget]);

  // The Paychecks tour (#260): the first time the list has paychecks, after Welcome has faded out, on this
  // tab with nothing over it. Its first steps are the header, so the list goes to the top first.
  const paychecksSeen = useTourStore((s) => s.paychecksSeen);
  const launchDone = useTourStore((s) => s.launchDone);
  const finishPaychecks = useTourStore((s) => s.finishPaychecks);
  const tourLabels = useTourLabels();
  const { scrollToRow, glideTo, tourPosition } = scroll;
  const tourDue =
    !paychecksSeen &&
    launchDone &&
    segments.length === 2 &&
    tab === PAYCHECKS_TAB &&
    hasIncome &&
    !welcomeShown &&
    swapTop === null &&
    rows.length > 0 &&
    !toastUp;
  const [tourOn, setTourOn] = useState(false);
  useAnimatedReaction(
    () => (tourDue ? tourPosition.value : null),
    (position, previous) => {
      if (position === previous) return;
      // Request once. A drag can interrupt the glide without starting another under the finger.
      if (previous === null && position !== null && position !== "ready") glideTo(LIST_TOP, 0);
      if (position === "ready" || previous === "ready") scheduleOnRN(setTourOn, position === "ready");
    },
  );
  const handleTourDone = useCallback(() => {
    finishPaychecks();
    if (homeTarget !== LIST_TOP && homeRow) scrollToRow(homeTarget, homeRow.monthIndex);
  }, [finishPaychecks, homeTarget, homeRow, scrollToRow]);
  const hasBills = expenses.length > 0;
  const inStatusColumn = statusColumn(0, insets) !== undefined;
  const tourSteps = useMemo<TourStep[]>(
    () => [
      { target: "paychecksAmount", body: t("tour.paychecks.amount") },
      { target: "paychecksCard", body: t(hasBills ? "tour.paychecks.card" : "tour.paychecks.cardNoBills") },
      { target: "paychecksChart", body: t("tour.paychecks.chart") },
      // Unfolded upright, two columns put the tabs in iOS's sidebar, which is hidden: no tab bar to light.
      // Android keeps its tab bar at the bottom when unfolded, so the fold never changes the step count there.
      ...(Platform.OS === "ios" && columns && !inStatusColumn
        ? []
        : [{ rect: TAB_BAR_RECT, body: t("tour.paychecks.tabs", { income: t("tabs.income"), expenses: t("tabs.expenses") }) }]),
      { rect: gearRect(columns !== undefined), body: t("tour.paychecks.settings", { settings: t("screens.settings") }) },
    ],
    [t, hasBills, columns, inStatusColumn]
  );
  

  // Free shows this month and next. Where the months Pro adds would continue,
  // before the first row and after the last, a row opens the paywall instead.
  const showEarlierMonths = useMemo(
    () => !isPro && hasEarlierMonths(incomeSources, new Date(), PAST_MONTHS.free),
    [isPro, incomeSources]
  );

  const gutters = useGutters();
  const showsPaycheck = hasIncome && columns !== undefined && shownPaycheck !== undefined;
  const contentPaddingRight = showsPaycheck ? columns.pastMiddle : gutters.paddingRight;
  const listContentStyle = useMemo(
    () => [styles.listContent, gutters, { paddingRight: contentPaddingRight }, LARGE_TITLE_LIST_CONTENT],
    [gutters, contentPaddingRight]
  );
  const welcomeOverlayStyle = useMemo(
    () => swapTop === null ? null : [styles.welcomeHold, gutters, { top: swapTop }, welcomeHoldStyle],
    [gutters, swapTop, welcomeHoldStyle]
  );
  const paneStyle = useMemo(
    () =>
      columns
        ? [styles.pane, { width: columns.endWidth + gutters.paddingRight, backgroundColor: colors.screenBackground }]
        : undefined,
    [columns, gutters, colors]
  );
  const paneContentStyle = useMemo(
    () => ({
      // The date tile lines up with the first line of the list's header
      paddingTop: MEASUREMENTS.spacing.md,
      paddingLeft: 0,
      paddingRight: gutters.paddingRight,
      paddingBottom: insets.bottom + MEASUREMENTS.spacing.bottom,
    }),
    [gutters, insets.bottom]
  );

  // The list is the screen's root in both the welcome and the paychecks state: iOS only collapses the
  // large title when the scroll view is the first view. The header is drawn over it.
  return (
    <>
      <PaychecksList
        scroll={scroll}
        rows={rows}
        homeIndex={homeIndex}
        hasIncome={hasIncome}
        showEarlierMonths={showEarlierMonths}
        renderPaycheck={renderPaycheck}
        contentContainerStyle={listContentStyle}
        onAddIncome={handleAddIncome}
        onTrySample={handleTrySample}
        welcomeRef={welcomeRef}
      />
      {hasIncome && months.length > 0 ? (
        <PaychecksHeader
          scroll={scroll}
          months={months}
          rows={rows}
          homeIndex={homeIndex}
          homeTarget={homeTarget}
          paddingLeft={gutters.paddingLeft}
          paddingRight={contentPaddingRight}
          heroRef={heroRef}
        />
      ) : null}
      {showsPaycheck ? (
        <View style={paneStyle}>
          {/* Keyed: another paycheck is drawn afresh, its rows do not slide in from the last one's */}
          <PayDateDetail
            key={`${shownPaycheck.payDate}|${shownPaycheck.sourceId}`}
            payDate={shownPaycheck.payDate}
            sourceId={shownPaycheck.sourceId}
            contentContainerStyle={paneContentStyle}
            embedded
          />
        </View>
      ) : null}
      {welcomeOverlayStyle ? (
        // Side padding as the list's content, not the measured x, which RTL would put on the wrong side
        <Animated.View
          style={welcomeOverlayStyle}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Welcome onAddIncome={handleAddIncome} onTrySample={handleTrySample} />
        </Animated.View>
      ) : null}
      {/* Renders nothing here: the overlay is drawn by the root's TourProvider, over the headers and tab bar */}
      <Tour
        id="paychecks"
        steps={tourSteps}
        labels={tourLabels}
        seen={paychecksSeen}
        enabled={tourDue && tourOn}
        onFinish={handleTourDone}
        // Two columns: the card keeps to the list's side of the fold
        avoidX={columns ? windowWidth / 2 : undefined}
        // Large text beside a tall target: the card covers part of the cutout rather than scrolling its text
        overlapCutout
      />
    </>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: MEASUREMENTS.spacing.bottom,
  },
  welcomeHold: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  // Beside the list, from the window's middle to its end edge; the list is the screen's root view
  pane: {
    position: "absolute",
    top: 0,
    bottom: 0,
    end: 0,
  },
});
