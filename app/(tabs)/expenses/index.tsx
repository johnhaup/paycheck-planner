import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import {
  BackHandler,
  Platform,
  View,
  Pressable,
  SectionList,
  StyleSheet,
  type HostInstance,
  type SectionListData,
  type NativeSyntheticEvent,
} from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import type { SearchBarCommands } from "react-native-screens";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useStore } from "@/store";
import { useColors } from "@/hooks/useColors";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { useT } from "@/hooks/useLocale";
import { MEASUREMENTS } from "@/constants/measurements";
import { DIM_ON_PRESS } from "@/constants/press";
import { useGutters } from "@/hooks/useGutters";
import { useColumns } from "@/hooks/useColumns";
import { COLUMN_GAP } from "@/constants/layout";
import { LARGE_TITLE_LIST, LARGE_TITLE_LIST_CONTENT } from "@/constants/direction";
import { AppText } from "@/components/AppText";
import { closeOpenSwipeRow } from "@/components/AppSwipeActions";
import { AppCountUpText } from "@/components/AppCountUpText";
import { AppEmptyState } from "@/components/AppEmptyState";
import { AppFab } from "@/components/AppFab";
import { AppSectionHeader } from "@/components/AppSectionHeader";
import { AppSegmentedControl, type SegmentOption } from "@/components/AppSegmentedControl";
import { ExpenseRow } from "@/components/expenses/ExpenseRow";
import { openPaymentLink } from "@/utils/links";
import { withUndo } from "@/utils/undo";
import { ask } from "@/services/ask";
import {
  buildExpenseSections,
  summarizeExpenses,
  type ExpenseFilter,
  type ExpenseSort,
  type ExpenseListItem,
  type ExpenseSection,
} from "@/utils/expenseSections";
import { LayoutAnimationConfig } from "react-native-reanimated";
import {
  AppAnimatedListCell,
  ListCellAnimationContext,
  useListSwap,
} from "@/components/AppAnimatedListCell";
import { useScrollKeptOnResize } from "@/hooks/useScrollKeptOnResize";
import { hapticSelection } from "@/utils/haptics";
import { focusBarButton } from "@/utils/barButtonFocus";

/**
 * One item of the list: a bill, or on a regular-width screen (iPhone Duo or Pixel 9 Pro Fold unfolded)
 * the whole list as two columns of sections, each section's header and total above its own card.
 */
type ExpenseLine = { kind: "bill"; item: ExpenseListItem } | { kind: "columns"; columns: ExpenseSection[][] };
type LineSection = Omit<ExpenseSection, "data"> & { data: ExpenseLine[] };

function keyExtractor(line: ExpenseLine) {
  return line.kind === "bill" ? line.item.expense.id : "columns";
}

function renderSectionHeader({ section }: { section: SectionListData<ExpenseLine, LineSection> }) {
  // The wide layout draws each header inside its column
  return section.title ? <AppSectionHeader title={section.title} trailing={section.total} inline /> : null;
}

/** Sections stay whole and in order; each goes to the column that is shorter so far */
function splitIntoColumns(sections: ExpenseSection[]): ExpenseSection[][] {
  const columns: ExpenseSection[][] = [[], []];
  const heights = [0, 0];
  for (const section of sections) {
    const at = heights[1] < heights[0] ? 1 : 0;
    columns[at].push(section);
    // A header weighs about one row
    heights[at] += section.data.length + 1;
  }
  return columns;
}

export default function ExpensesScreen() {
  const router = useRouter();
  const colors = useColors();
  const scrollRef = useRef<SectionList<ExpenseLine, LineSection>>(null);
  const keptScroll = useScrollKeptOnResize(scrollRef);
  const { format: formatMoney } = useMoneyFormat();
  const t = useT();
  const expenses = useStore((s) => s.expenses);
  const incomeSources = useStore((s) => s.incomeSources);
  const assignments = useStore((s) => s.assignments);
  const deleteExpense = useStore((s) => s.deleteExpense);
  const hasExpenses = expenses.length > 0;
  const [filter, setFilter] = useState<ExpenseFilter>("all");
  const [sort, setSort] = useState<ExpenseSort>("default");
  const [query, setQuery] = useState("");
  const searchBarRef = useRef<SearchBarCommands>(null);
  // Android only: onOpen and onClose come from the Android search bar
  const [searchOpen, setSearchOpen] = useState(false);
  // Deleting the last bill removes the search bar without onClose
  if (!hasExpenses && searchOpen) {
    setSearchOpen(false);
    setQuery("");
  }
  // Filter, sort and search swap the rows; only adds and deletes animate them
  const { animated, swap: swapRows } = useListSwap();
  // A row left swiped open would come back open in the new results
  const swap = useCallback(
    (change: () => void) => {
      closeOpenSwipeRow();
      swapRows(change);
    },
    [swapRows]
  );

  const handleAdd = useCallback(() => {
    router.push("/expense-form");
  }, [router]);

  const handleEdit = useCallback(
    (id: string) => {
      router.push({ pathname: "/expense-form", params: { id } });
    },
    [router]
  );

  const handleDelete = useCallback(
    (id: string) => {
      const payee = expenses.find((e) => e.id === id)?.payee ?? "";
      withUndo(t("toasts.expenseDeleted", { payee }), () => deleteExpense(id));
    },
    [expenses, deleteExpense, t]
  );

  const columns = useColumns();
  const startColumnStyle = useMemo(() => (columns ? { width: columns.startWidth } : undefined), [columns]);

  const renderBill = useCallback(
    (item: ExpenseListItem, index: number, count: number) => (
      <ExpenseRow
        expense={item.expense}
        meta={item.meta}
        cadence={item.cadence}
        tintIndex={item.tintIndex}
        goalProgress={item.goalProgress}
        isFirst={index === 0}
        isLast={index === count - 1}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onOpenLink={openPaymentLink}
      />
    ),
    [handleEdit, handleDelete]
  );

  const renderItem = useCallback(
    ({
      item: line,
      index,
      section,
    }: {
      item: ExpenseLine;
      index: number;
      section: SectionListData<ExpenseLine, LineSection>;
    }) => {
      if (line.kind === "bill") return renderBill(line.item, index, section.data.length);
      return (
        <View style={styles.line}>
          {line.columns.map((column, i) => (
            <View
              key={column[0]?.key ?? i}
              style={[i === 0 ? startColumnStyle : styles.endColumn, i === 0 ? styles.startColumn : null]}
            >
              {column.map((s) => (
                <View key={s.key}>
                  <AppSectionHeader title={s.title} trailing={s.total} />
                  {s.data.map((item, k) => (
                    <View key={item.expense.id}>{renderBill(item, k, s.data.length)}</View>
                  ))}
                </View>
              ))}
            </View>
          ))}
        </View>
      );
    },
    [renderBill, startColumnStyle]
  );

  const handleSearch = useCallback(
    (e: NativeSyntheticEvent<{ text: string }>) => {
      const text = e.nativeEvent.text;
      swap(() => setQuery(text));
    },
    [swap]
  );

  const handleSearchOpen = useCallback(() => setSearchOpen(true), []);

  const handleSearchClose = useCallback(() => {
    setSearchOpen(false);
    swap(() => setQuery(""));
  }, [swap]);

  // Android: Back closes an open search (clears it, full list back) before it leaves the tab.
  // The search bar's own native Back override does not catch it under the native tabs (#361).
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android" || !searchOpen) return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        searchBarRef.current?.cancelSearch();
        handleSearchClose();
        return true;
      });
      return () => subscription.remove();
    }, [searchOpen, handleSearchClose])
  );

  const handleFilterChange = useCallback(
    (next: ExpenseFilter) => {
      swap(() => setFilter(next));
    },
    [swap]
  );

  const sortButtonRef = useRef<HostInstance>(null);
  // iOS: a new object each time the Sort sheet is answered or cancelled
  const [sortFocus, setSortFocus] = useState<{ label: string }>();

  const applySort = useCallback(
    (next: ExpenseSort) => {
      if (next !== sort) hapticSelection();
      swap(() => setSort(next));
    },
    [swap, sort]
  );

  const handleSortPress = useCallback(async () => {
    const sorts: ExpenseSort[] = ["default", "amount", "name"];
    const next = await ask(
      t("expenses.sort.title"),
      undefined,
      [
        ...sorts.map((s) => ({ label: t(`expenses.sort.${s}`), value: s })),
        { label: t("common.cancel"), value: undefined, role: "cancel" as const },
      ],
      // Android: the header Pressable. iOS: a native bar button item has no ref; `focusBarButton` below returns focus
      { returnFocus: sortButtonRef }
    );
    if (Platform.OS === "ios") setSortFocus({ label: t("expenses.sort.title") });
    if (next) applySort(next);
  }, [t, applySort]);

  const renderSortButton = useCallback(
    () => (
      <Pressable
        ref={sortButtonRef}
        style={DIM_ON_PRESS}
        onPress={handleSortPress}
        hitSlop={MEASUREMENTS.hitSlop}
        accessibilityRole="button"
        accessibilityLabel={t("expenses.sort.title")}
      >
        <Ionicons name="swap-vertical" size={22} color={colors.textDefault} />
      </Pressable>
    ),
    [handleSortPress, colors, t]
  );

  // iOS 27 turns a tap anywhere on the navigation bar into scroll to top, which slides the
  // hidden search bar out (HAU-868). A React view in the bar does not stop that; a native
  // UIBarButtonItem does, so on iOS Sort is one.
  const renderSortItems = useCallback(
    () => [
      {
        type: "button" as const,
        label: t("expenses.sort.title"),
        icon: { type: "sfSymbol" as const, name: "arrow.up.arrow.down" as const },
        tintColor: colors.textDefault,
        onPress: handleSortPress,
      },
    ],
    [handleSortPress, colors, t]
  );

  const screenOptions = useMemo(
    () => ({
      ...(Platform.OS === "ios"
        ? { unstable_headerRightItems: hasExpenses ? renderSortItems : undefined }
        : { headerRight: hasExpenses ? renderSortButton : undefined }),
      headerSearchBarOptions: hasExpenses
        ? {
            ref: searchBarRef,
            placeholder: t("expenses.searchPlaceholder"),
            onChangeText: handleSearch,
            onOpen: handleSearchOpen,
            onClose: handleSearchClose,
            // Android: the magnifier shares the sort icon's colour in both themes
            headerIconColor: colors.textDefault,
            textColor: colors.textDefault,
            hintTextColor: colors.textSecondary,
            // The in-field hint magnifier ignores headerIconColor (dark on dark in Dark mode)
            shouldShowHintSearchIcon: false,
          }
        : undefined,
    }),
    [
      hasExpenses,
      renderSortItems,
      renderSortButton,
      handleSearch,
      handleSearchOpen,
      handleSearchClose,
      t,
      colors.textDefault,
      colors.textSecondary,
    ]
  );

  const visibleExpenses = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return needle ? expenses.filter((e) => e.payee.toLocaleLowerCase().includes(needle)) : expenses;
  }, [expenses, query]);

  const filterOptions = useMemo<SegmentOption<ExpenseFilter>[]>(
    () => [
      { value: "all", label: t("expenses.filters.all") },
      { value: "recurring", label: t("expenses.filters.recurring") },
      { value: "one-time", label: t("expenses.filters.oneTime") },
    ],
    [t]
  );

  const wide = columns !== undefined;
  const sections = useMemo(
    () => {
      const built = buildExpenseSections(visibleExpenses, incomeSources, assignments, filter, sort, formatMoney);
      if (wide) {
        if (built.length === 0) return [];
        const columns = splitIntoColumns(built);
        return [{ key: "columns", title: "", total: "", data: [{ kind: "columns" as const, columns }] }];
      }
      return built.map(
        (section): LineSection => ({
          ...section,
          data: section.data.map((item) => ({ kind: "bill" as const, item })),
        })
      );
    },
    // t changes with the language, which changes the section labels
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleExpenses, incomeSources, assignments, filter, sort, formatMoney, wide, t]
  );

  const summary = useMemo(
    () => summarizeExpenses(expenses, incomeSources),
    [expenses, incomeSources]
  );

  const summaryAmounts = useMemo(() => [summary.monthlyTotal], [summary.monthlyTotal]);
  const templateSummary = useCallback(
    (amounts: readonly string[]) =>
      t("expenses.monthlySummary", { amount: amounts[0], count: summary.recurringCount }),
    [t, summary.recurringCount]
  );

  const listHeader = useMemo(
    () => (
      <View style={startColumnStyle ? styles.headerWide : styles.header}>
        <AppCountUpText variant="meta" style={startColumnStyle} amounts={summaryAmounts} template={templateSummary} />
        <View style={startColumnStyle ? styles.endColumn : undefined}>
          <AppSegmentedControl options={filterOptions} value={filter} onChange={handleFilterChange} />
        </View>
      </View>
    ),
    [summaryAmounts, templateSummary, filter, filterOptions, handleFilterChange, startColumnStyle]
  );

  const listEmpty = useMemo(
    () =>
      hasExpenses ? (
        <AppText variant="meta" center style={styles.filterEmpty}>
          {query.trim() ? t("expenses.noMatches", { query: query.trim() }) : t("expenses.nothingHere")}
        </AppText>
      ) : (
        <AppEmptyState
          icon="receipt-outline"
          title={t("expenses.emptyTitle")}
          body={t("expenses.emptyBody")}
          actionLabel={t("expenses.addExpense")}
          onAction={handleAdd}
        />
      ),
    [hasExpenses, query, handleAdd, t]
  );

  const gutters = useGutters();
  const emptyGutters = useGutters(0);
  const contentStyle = useMemo(
    () =>
      hasExpenses
        ? [styles.listContent, gutters, LARGE_TITLE_LIST_CONTENT]
        : [styles.emptyContent, emptyGutters, LARGE_TITLE_LIST_CONTENT],
    [hasExpenses, gutters, emptyGutters]
  );

  // An effect, as App Kit's own `returnFocus`: it runs after the commit in which the Ask provider
  // un-hides the screen from VoiceOver; a call right after the `await` can reach UIKit before that
  useEffect(() => {
    if (sortFocus) focusBarButton(sortFocus.label);
  }, [sortFocus]);

  // The list is the screen's root view so iOS collapses the large title on scroll
  return (
    <>
      <Stack.Screen options={screenOptions} />
      <ListCellAnimationContext.Provider value={animated}>
        <LayoutAnimationConfig skipEntering>
          <SectionList
            ref={scrollRef}
            {...keptScroll}
            style={LARGE_TITLE_LIST}
            sections={sections}
            CellRendererComponent={AppAnimatedListCell}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            ListHeaderComponent={hasExpenses ? listHeader : undefined}
            ListEmptyComponent={listEmpty}
            stickySectionHeadersEnabled={false}
            onScrollBeginDrag={closeOpenSwipeRow}
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={contentStyle}
          />
        </LayoutAnimationConfig>
      </ListCellAnimationContext.Provider>
      <AppFab accessibilityLabel={t("expenses.addExpense")} onPress={handleAdd} />
    </>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingTop: MEASUREMENTS.spacing.md,
    paddingBottom: MEASUREMENTS.fabSize + MEASUREMENTS.spacing.bottom,
  },
  emptyContent: {
    flexGrow: 1,
    paddingBottom: MEASUREMENTS.fabSize + MEASUREMENTS.spacing.bottom,
  },
  header: {
    gap: MEASUREMENTS.spacing.base,
  },
  // Regular width: the summary in the first column, the filter in the second, clear of the middle
  headerWide: {
    flexDirection: "row",
    alignItems: "center",
    gap: COLUMN_GAP,
  },
  line: {
    flexDirection: "row",
    gap: COLUMN_GAP,
  },
  endColumn: {
    flex: 1,
  },
  startColumn: {
    flexGrow: 0,
  },
  filterEmpty: {
    marginTop: MEASUREMENTS.spacing.section,
  },
});
