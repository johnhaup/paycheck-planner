import { useMemo } from "react";
import { addMonths, startOfMonth } from "date-fns";
import { useT } from "@/hooks/useLocale";
import {
  formatPayDate,
  getMonthlySlotCount,
  getPaychecks,
  getRepeatMonths,
  isAlternatePaycheck,
  isRepeatMonth,
  parseLocalDate,
} from "@/utils/payDates";
import { formatMonthShort, formatShortDate } from "@/utils/dates";
import type { Expense, ExpenseKind, IncomeSource, LinkSchedule, PaycheckSlot } from "@/types";

interface Args {
  existing: Expense | undefined;
  kind: ExpenseKind;
  incomeSources: IncomeSource[];
  selectedSourceId: string | undefined;
  /** How often as the user chose it; a due day or the source's pay schedule can overrule it */
  linkSchedule: LinkSchedule;
  paycheckSlot: PaycheckSlot;
  repeatStart: string | undefined;
  dueDay: string;
}

/** What the form's choices come to: the schedule in effect, which sections show and what is saved. */
export function useExpenseSchedule({
  existing,
  kind,
  incomeSources,
  selectedSourceId,
  linkSchedule,
  paycheckSlot,
  repeatStart,
  dueDay,
}: Args) {
  const t = useT();

  const selectedSource = useMemo(
    () => incomeSources.find((s) => s.id === selectedSourceId),
    [incomeSources, selectedSourceId]
  );
  const slotCount = useMemo(
    () => (selectedSource ? getMonthlySlotCount(selectedSource) : 0),
    [selectedSource]
  );

  const isOneTime = existing ? !existing.isRecurring : false;
  const isSetAside = kind === "set-aside";
  // Switching to a source with fewer paychecks per month clamps the choice
  const effectiveSlot: PaycheckSlot =
    paycheckSlot === "last" ? "last" : Math.min(paycheckSlot, Math.max(slotCount - 1, 0));
  // Linked recurring bills can carry a due day, which picks the paycheck in place of the schedule
  const canHaveDueDay = !isOneTime && !isSetAside && !!selectedSource;
  // Every 2 weeks has its own due dates, so it takes the place of the due day; set-asides go by paycheck
  const isTwoWeeks = canHaveDueDay && linkSchedule === "every-2-weeks";
  const hasDueDay = canHaveDueDay && !isTwoWeeks && dueDay.trim() !== "";

  // A due day picks the paycheck within a month, so with one the schedule goes by month. Without
  // one, Monthly is every paycheck for a source paid once a month, so that source doesn't offer it.
  const schedule: LinkSchedule = isTwoWeeks
    ? "every-2-weeks"
    : hasDueDay
      ? getRepeatMonths(linkSchedule) === undefined
        ? "monthly"
        : linkSchedule
      : (linkSchedule === "monthly" && slotCount < 2) || linkSchedule === "every-2-weeks"
        ? "every-paycheck"
        : linkSchedule;
  const repeatMonths = getRepeatMonths(schedule);
  const isMonthly = !hasDueDay && slotCount > 1 && repeatMonths !== undefined;
  // Saved under a due day too (the due day wins while set), so clearing it brings the old schedule
  // and paycheck back instead of every paycheck (HAU-417)
  const savedSchedule: LinkSchedule = hasDueDay ? linkSchedule : schedule;
  const keepsSlot = slotCount > 1 && getRepeatMonths(savedSchedule) !== undefined;

  // Every other paycheck starts on one of the next two paychecks; every 3, 6 or 12 months in one
  // of the next 3, 6 or 12 months. Together they cover every way the repeat can fall.
  const startOptions = useMemo(() => {
    if (!selectedSource) return [];
    if (schedule === "every-other-paycheck") {
      return getPaychecks(selectedSource, new Date(), 2).map((p) => ({
        value: formatPayDate(p.date),
        label: formatShortDate(p.date),
      }));
    }
    if (repeatMonths === undefined || repeatMonths === 1) return [];
    const thisMonth = startOfMonth(new Date());
    return Array.from({ length: repeatMonths }, (_, i) => {
      const month = addMonths(thisMonth, i);
      return { value: formatPayDate(month), label: formatMonthShort(month) };
    });
    // t changes with the language, which changes the labels
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSource, schedule, repeatMonths, t]);

  // A saved start may lie in the past; pick the option it repeats into
  const effectiveStart = useMemo(() => {
    if (!selectedSource || startOptions.length === 0) return undefined;
    if (!repeatStart) return startOptions[0].value;
    const start = parseLocalDate(repeatStart);
    const match = startOptions.find(({ value }) =>
      schedule === "every-other-paycheck"
        ? isAlternatePaycheck(selectedSource, parseLocalDate(value), start)
        : isRepeatMonth(parseLocalDate(value), repeatMonths ?? 1, start)
    );
    return (match ?? startOptions[0]).value;
  }, [selectedSource, startOptions, repeatStart, schedule, repeatMonths]);

  return {
    isOneTime,
    isSetAside,
    selectedSource,
    slotCount,
    effectiveSlot,
    canHaveDueDay,
    isTwoWeeks,
    hasDueDay,
    schedule,
    isMonthly,
    savedSchedule,
    keepsSlot,
    startOptions,
    effectiveStart,
  };
}
