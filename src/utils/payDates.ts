import {
  addDays,
  addWeeks,
  differenceInCalendarDays,
  max,
  addMonths,
  setDate,
  startOfDay,
  isAfter,
  isBefore,
  isEqual,
  format,
  getDay,
  subDays,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { formatOrdinal, t } from "@/localization/i18n";
import { formatDayOfMonth, formatWeekday } from "@/utils/dates";
import type { Expense, IncomeSource, LinkSchedule, PaycheckSlot } from "@/types";

export interface Paycheck {
  date: Date;
  /**
   * First day of the month this paycheck is scheduled in. A semi-monthly pay day on a weekend is paid
   * the Friday before, which can be in the month before: bills that go by month follow this, not `date`.
   */
  month: Date;
  /** 0-based position of this paycheck within its month (see getMonthlySlotCount) */
  ordinal: number;
  /** True for the final paycheck of its month, including an extra 3rd/5th one */
  isLast: boolean;
}

/** Parse a YYYY-MM-DD string as local midnight (not UTC). */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Whether a value is a real calendar day written YYYY-MM-DD. A route's params come from a link, so anything can arrive. */
export function isLocalDate(value: unknown): value is string {
  return typeof value === "string" && LOCAL_DATE.test(value) && formatPayDate(parseLocalDate(value)) === value;
}

/** Older backups can omit the two days (defaults to 1 and 15) or have two equal days. */
export function hasPaySchedule(source: unknown): boolean {
  if (typeof source !== "object" || !source || !("payFrequency" in source)) return false;
  if (!("firstPayDate" in source) || !isLocalDate(source.firstPayDate)) return false;
  const frequency = source.payFrequency;
  if (frequency !== "semi-monthly") return frequency === "weekly" || frequency === "biweekly" || frequency === "monthly";
  if (!("semiMonthlyDays" in source) || source.semiMonthlyDays === undefined) return true;
  const days = source.semiMonthlyDays;
  return Array.isArray(days) && days.length === 2 && days.every((day) => Number.isInteger(day) && day >= 1 && day <= 31);
}

/** Upcoming paychecks for an income source, starting on or after `from`. */
export function getPaychecks(source: IncomeSource, from: Date, count: number): Paycheck[] {
  return generatePaychecks(source, from, (_date, taken) => taken < count);
}

/** Every paycheck for an income source from `from` through `until`, inclusive. */
export function getPaychecksThrough(source: IncomeSource, from: Date, until: Date): Paycheck[] {
  return generatePaychecks(source, from, (date) => date <= until);
}

/**
 * Walk pay dates forward from `from`, keeping each one while `accept` returns
 * true for it and the number of paychecks already taken.
 */
function generatePaychecks(
  source: IncomeSource,
  from: Date,
  accept: (date: Date, taken: number) => boolean
): Paycheck[] {
  // Old restores can leave an empty day list. The monthly loop then never reaches accept.
  if (!hasPaySchedule(source) || !Number.isFinite(from.getTime())) return [];
  const paychecks: Paycheck[] = [];
  const anchor = startOfDay(parseLocalDate(source.firstPayDate));
  const start = startOfDay(from);

  if (source.payFrequency === "semi-monthly") {
    const days = getSemiMonthlyDays(source);
    let current = startOfDay(new Date(start.getFullYear(), start.getMonth(), 1));

    // Ordinal follows the scheduled day, so a weekend shift into the previous
    // month doesn't change which "slot" the paycheck fills.
    const back = (date: Date) => {
      const dayBefore = subDays(date, 1);
      return source.adjustToWorkday ? shiftToFriday(dayBefore) : dayBefore;
    };
    // Two days can land on one date (30 and 31 in February, or a weekend shifted to its Friday),
    // and so can a month's last day and the next month's first (Sat the 28th and Sun the 1st).
    // A paycheck is its source and date, so the earlier one moves a day back to stay its own.
    const monthDates = (month: Date, nextFirst?: Date) => {
      const dates = days.map((day) => {
        const nominal = setDate(month, Math.min(day, daysInMonth(month)));
        return source.adjustToWorkday ? shiftToFriday(nominal) : nominal;
      });
      const last = dates.length - 1;
      if (nextFirst && !isBefore(dates[last], nextFirst)) dates[last] = back(nextFirst);
      for (let i = last - 1; i >= 0; i--) {
        if (!isBefore(dates[i], dates[i + 1])) dates[i] = back(dates[i + 1]);
      }
      return dates;
    };

    while (true) {
      const dates = monthDates(current, monthDates(addMonths(current, 1))[0]);
      for (const [ordinal, adjusted] of dates.entries()) {
        if (isBefore(adjusted, start)) continue;
        if (!accept(adjusted, paychecks.length)) return paychecks;
        paychecks.push({ date: adjusted, month: current, ordinal, isLast: ordinal === days.length - 1 });
      }
      current = addMonths(current, 1);
    }
  }

  if (source.payFrequency === "monthly") {
    // Clamp per month so an anchor on the 31st pays on the last day of shorter
    // months instead of overflowing into the next one. Nothing before the first
    // pay date: a source starting next month has no paycheck this month.
    const first = isBefore(start, anchor) ? anchor : start;
    let month = new Date(first.getFullYear(), first.getMonth(), 1);
    while (true) {
      const date = setDate(month, Math.min(anchor.getDate(), daysInMonth(month)));
      if (!isBefore(date, first)) {
        if (!accept(date, paychecks.length)) return paychecks;
        paychecks.push({ date, month, ordinal: 0, isLast: true });
      }
      month = addMonths(month, 1);
    }
  }

  // weekly or biweekly
  const weekStep = source.payFrequency === "weekly" ? 1 : 2;
  let current = anchor;

  // Advance to the first pay date on or after `start`
  while (isBefore(current, start)) {
    current = addWeeks(current, weekStep);
  }

  while (accept(current, paychecks.length)) {
    const next = addWeeks(current, weekStep);
    paychecks.push({
      date: current,
      month: startOfMonth(current),
      ordinal: Math.floor((current.getDate() - 1) / (7 * weekStep)),
      isLast: next.getMonth() !== current.getMonth(),
    });
    current = next;
  }

  return paychecks;
}

/** Find the paycheck on a specific pay date (YYYY-MM-DD) for an income source. */
export function getPaycheck(source: IncomeSource, payDate: string): Paycheck | undefined {
  const target = parseLocalDate(payDate);
  return getPaychecks(source, subDays(target, 7), 4).find((p) => isEqual(p.date, target));
}

/** Weekly and bi-weekly months sometimes hold an extra paycheck. */
export function hasExtraPaychecks(source: IncomeSource): boolean {
  return source.payFrequency === "weekly" || source.payFrequency === "biweekly";
}

/**
 * Number of paychecks every month is guaranteed to have. Extra paychecks in
 * longer months (a 3rd biweekly or 5th weekly check) are only reachable via
 * the "last" slot.
 */
export function getMonthlySlotCount(source: IncomeSource): number {
  switch (source.payFrequency) {
    case "weekly":
      return 4;
    case "biweekly":
    case "semi-monthly":
      return 2;
    case "monthly":
      return 1;
  }
}

/** "15th" for semi-monthly slots, else "2nd paycheck" ("2nd" when `short`); "Last paycheck" ("Last"). */
export function getPaycheckSlotLabel(source: IncomeSource, slot: PaycheckSlot, short = false): string {
  if (slot === "last") return short ? t("expenses.slot.lastShort") : t("expenses.slot.last");
  if (source.payFrequency === "semi-monthly") {
    return t("expenses.slot.dayOfMonth", dayOfMonthOptions(getSemiMonthlyDays(source)[slot] ?? slot + 1));
  }
  const ordinal = formatOrdinal(slot + 1);
  return short ? ordinal : t("expenses.slot.ordinalPaycheck", { ordinal });
}

/** Months between the months a bill lands in, for schedules that go by month. */
const REPEAT_MONTHS: Partial<Record<LinkSchedule, number>> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  yearly: 12,
};

export function getRepeatMonths(schedule: LinkSchedule | undefined): number | undefined {
  return REPEAT_MONTHS[schedule ?? "every-paycheck"];
}

/** Months between the months a linked expense lands in, or undefined if it goes by paycheck. A due day goes by month. */
export function getExpenseRepeatMonths(expense: Expense): number | undefined {
  return getRepeatMonths(expense.linkSchedule) ?? (expense.dueDay !== undefined ? 1 : undefined);
}

/** The paycheck slot within its months a linked expense targets, or undefined if any paycheck counts. */
export function getLinkedSlot(expense: Expense, source: IncomeSource): PaycheckSlot | undefined {
  const slotCount = getMonthlySlotCount(source);
  if (getRepeatMonths(expense.linkSchedule) === undefined || slotCount < 2) return undefined;
  const slot = expense.paycheckOrdinal ?? 0;
  if (slot === "last") return slot;
  // Clamp in case the source's frequency changed to one with fewer paychecks
  return Math.min(slot, slotCount - 1);
}

/** Whether `date` falls in a month that is a whole number of `months` away from `start`'s month. */
export function isRepeatMonth(date: Date, months: number, start: Date): boolean {
  const diff = date.getFullYear() * 12 + date.getMonth() - (start.getFullYear() * 12 + start.getMonth());
  return ((diff % months) + months) % months === 0;
}

/** Whether `date` is an even number of paychecks away from the first paycheck on or after `start`. */
export function isAlternatePaycheck(source: IncomeSource, date: Date, start: Date): boolean {
  const anchor = getPaychecks(source, start, 1)[0]?.date ?? start;
  const [from, until] = isBefore(date, anchor) ? [date, anchor] : [anchor, date];
  // Inclusive of both ends, so the anchor itself counts as one
  return getPaychecksThrough(source, from, until).length % 2 === 1;
}

/** Where an expense's repeat starts; bills saved without one start with the source. */
function getRepeatStart(expense: Expense, source: IncomeSource): Date {
  return parseLocalDate(expense.repeatStart ?? source.firstPayDate);
}

/** A due day in the month of `date`, so 31 means the month's last day. */
export function getDueDayInMonth(dueDay: number, date: Date): number {
  return Math.min(dueDay, daysInMonth(date));
}

/**
 * The paycheck a bill due on `dueDay` lands on in the month of `date`: the last of that month's
 * paychecks on or before the due day, or the month's first paycheck when none is. The month's
 * paychecks are those scheduled in it, so one paid the Friday before the 1st counts and is early
 * enough for a bill due on the 5th. In the source's first month a bill due before the first
 * paycheck was due before the budget starts, so it lands on none.
 */
export function getDueDayPaycheckDate(source: IncomeSource, dueDay: number, date: Date): Date | undefined {
  // Monthly and semi-monthly schedules would otherwise invent paychecks before the first one
  const firstPayDate = parseLocalDate(source.firstPayDate);
  const monthStart = startOfMonth(date);
  const isFirstMonth = isAfter(firstPayDate, monthStart);
  const from = max([firstPayDate, subDays(monthStart, MAX_SHIFT_DAYS)]);
  const paychecks = getPaychecksThrough(source, from, endOfMonth(date)).filter((p) => isEqual(p.month, monthStart));
  const due = setDate(monthStart, getDueDayInMonth(dueDay, date));
  const onOrBefore = paychecks.filter((p) => !isAfter(p.date, due));
  return (onOrBefore.at(-1) ?? (isFirstMonth ? undefined : paychecks[0]))?.date;
}

/** More days than a scheduled pay day can move back: a weekend, plus making room for a second pay day on the same date. */
const MAX_SHIFT_DAYS = 7;

const TWO_WEEKS = 14;

/** A linked bill due every 14 days on its own dates. A due day wins over it, and set-asides go by paycheck. */
export function isEveryTwoWeeks(expense: Expense): boolean {
  return (
    expense.isRecurring &&
    expense.kind !== "set-aside" &&
    expense.linkSchedule === "every-2-weeks" &&
    expense.dueDay === undefined &&
    !!expense.repeatStart
  );
}

/** Whether `dueDate` (YYYY-MM-DD) is one of an every-2-weeks bill's due dates. */
export function isTwoWeekDueDate(expense: Expense, dueDate: string): boolean {
  if (!isEveryTwoWeeks(expense) || !expense.repeatStart) return false;
  return differenceInCalendarDays(parseLocalDate(dueDate), parseLocalDate(expense.repeatStart)) % TWO_WEEKS === 0;
}

/** An every-2-weeks bill's first due date on or after `from`. */
export function getNextTwoWeekDue(expense: Expense, from: Date): Date {
  const start = parseLocalDate(expense.repeatStart ?? formatPayDate(from));
  const steps = Math.ceil(differenceInCalendarDays(startOfDay(from), start) / TWO_WEEKS);
  return addDays(start, steps * TWO_WEEKS);
}

/**
 * The due dates (YYYY-MM-DD) of an every-2-weeks bill that land on this paycheck of its source:
 * those from the pay date up to the day before the next one, so each sits on the last paycheck on
 * or before it.
 */
export function getTwoWeekDueDates(expense: Expense, source: IncomeSource, paycheck: Paycheck): string[] {
  if (!isEveryTwoWeeks(expense) || expense.incomeSourceId !== source.id) return [];
  const next = getPaychecks(source, addDays(paycheck.date, 1), 1)[0]?.date;
  const dueDates: string[] = [];
  for (let due = getNextTwoWeekDue(expense, paycheck.date); next && isBefore(due, next); due = addDays(due, TWO_WEEKS)) {
    dueDates.push(formatPayDate(due));
  }
  return dueDates;
}

/** The paycheck a due date (YYYY-MM-DD) lands on: the source's last one on or before it, if it has started paying. */
export function getTwoWeekPaycheckDate(source: IncomeSource, dueDate: string): Date | undefined {
  const due = parseLocalDate(dueDate);
  // Monthly and semi-monthly schedules would otherwise invent paychecks before the first one
  const from = max([subDays(due, 31), parseLocalDate(source.firstPayDate)]);
  return getPaychecksThrough(source, from, due).at(-1)?.date;
}

/** "Due the 18th"; pass the paycheck's date to clamp 31 to that month's last day. */
export function formatDueDay(dueDay: number, date?: Date): string {
  return t("expenses.meta.dueDay", dayOfMonthOptions(date ? getDueDayInMonth(dueDay, date) : dueDay));
}

export function isExpenseLinkedToPaycheck(
  expense: Expense,
  sourceId: string,
  paycheck: Paycheck | undefined,
  source: IncomeSource | undefined
): boolean {
  if (expense.incomeSourceId !== sourceId || !source) return false;
  const schedule = expense.linkSchedule ?? "every-paycheck";
  if (expense.dueDay !== undefined) {
    // A due day picks the paycheck in each month the bill lands in
    if (!paycheck) return false;
    if (!isRepeatMonth(paycheck.month, getExpenseRepeatMonths(expense) ?? 1, getRepeatStart(expense, source))) {
      return false;
    }
    const target = getDueDayPaycheckDate(source, expense.dueDay, paycheck.month);
    return !!target && isEqual(target, paycheck.date);
  }
  if (schedule === "every-2-weeks") return !!paycheck && getTwoWeekDueDates(expense, source, paycheck).length > 0;
  const target = getLinkedSlot(expense, source);
  if (schedule === "every-paycheck" || (schedule === "monthly" && target === undefined)) return true;
  if (!paycheck) return false;
  if (schedule === "every-other-paycheck") {
    return isAlternatePaycheck(source, paycheck.date, getRepeatStart(expense, source));
  }
  // The scheduled month, like the slot: a 1st paid on Apr 30 is May's 1st
  if (!isRepeatMonth(paycheck.month, getRepeatMonths(schedule) ?? 1, getRepeatStart(expense, source))) return false;
  if (target === undefined) return true;
  return target === "last" ? paycheck.isLast : target === paycheck.ordinal;
}

/** What a linked expense costs per month on average, given how often it lands. */
export function getMonthlyCost(expense: Expense, source: IncomeSource): number {
  if (isEveryTwoWeeks(expense)) return (expense.amount * 26) / 12;
  const months = getExpenseRepeatMonths(expense);
  if (months !== undefined) return expense.amount / months;
  const perMonth = expense.amount * getPaychecksPerMonth(source);
  return expense.linkSchedule === "every-other-paycheck" ? perMonth / 2 : perMonth;
}

/** Average paychecks per month, for monthly totals. */
export function getPaychecksPerMonth(source: IncomeSource): number {
  switch (source.payFrequency) {
    case "weekly":
      return 52 / 12;
    case "biweekly":
      return 26 / 12;
    case "semi-monthly":
      return 2;
    case "monthly":
      return 1;
  }
}

/** "Semi-monthly · 15th & 30th", "Bi-weekly · Fridays", "Monthly · 2nd" */
export function describePaySchedule(source: IncomeSource): string {
  if (!hasPaySchedule(source)) {
    return source.payFrequency === "semi-monthly" && isLocalDate(source.firstPayDate) ? t("income.form.payDaysRange") : "—";
  }
  const anchor = parseLocalDate(source.firstPayDate);
  switch (source.payFrequency) {
    case "weekly":
      return t("income.schedule.weekly", { weekday: formatWeekday(anchor) });
    case "biweekly":
      return t("income.schedule.biweekly", { weekday: formatWeekday(anchor) });
    case "semi-monthly": {
      const [first, second] = getSemiMonthlyDays(source);
      return t("income.schedule.semiMonthly", {
        first: formatOrdinal(first),
        second: formatOrdinal(second),
        firstDate: formatDayOfMonth(new Date(2024, 0, first)),
        secondDate: formatDayOfMonth(new Date(2024, 0, second)),
      });
    }
    case "monthly":
      return t("income.schedule.monthly", dayOfMonthOptions(anchor.getDate()));
  }
}

/**
 * Languages pick whichever fits a date: the ordinal ("15th", "15.") or the
 * plain Intl day ("15日", "15").
 */
function dayOfMonthOptions(day: number) {
  return { day: formatOrdinal(day), date: formatDayOfMonth(new Date(2024, 0, day)) };
}

function getSemiMonthlyDays(source: IncomeSource): number[] {
  return [...(source.semiMonthlyDays ?? [1, 15])].sort((a, b) => a - b);
}

/** If the date falls on Saturday (6) or Sunday (0), shift to the preceding Friday. */
function shiftToFriday(date: Date): Date {
  const day = getDay(date);
  if (day === 6) return subDays(date, 1);
  if (day === 0) return subDays(date, 2);
  return date;
}

function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export function formatPayDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}
