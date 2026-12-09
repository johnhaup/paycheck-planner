import { getLocaleTag } from "@/stores/localeStore";

const formatters = new Map<string, Intl.DateTimeFormat>();

/** "ar-SA" → "ar-SA-u-ca-gregory", "ar-u-nu-latn" → "ar-u-ca-gregory-nu-latn" */
function gregorian(tag: string): string {
  return tag.includes("-u-") ? tag.replace("-u-", "-u-ca-gregory-") : `${tag}-u-ca-gregory`;
}

/**
 * Every formatter writes Gregorian dates: paychecks are grouped by Gregorian month, and a
 * region's default calendar (Hijri in ar-SA, Buddhist era in th-TH) would name two months the
 * same and show another year (#351). Digits still follow the locale. Hermes on iOS ignores the
 * `calendar` option, so the calendar goes on the tag.
 */
function formatter(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const tag = getLocaleTag();
  const key = `${tag}|${JSON.stringify(options)}`;
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.DateTimeFormat(gregorian(tag), options);
    formatters.set(key, cached);
  }
  return cached;
}

/** "Friday" */
export function formatWeekday(date: Date): string {
  return formatter({ weekday: "long" }).format(date);
}

/** "Fri, Oct 24" */
export function formatShortDate(date: Date): string {
  return formatter({ weekday: "short", month: "short", day: "numeric" }).format(date);
}

/** "Oct 24" */
export function formatMonthDay(date: Date): string {
  return formatter({ month: "short", day: "numeric" }).format(date);
}

/** "Friday, October 24" */
export function formatLongDate(date: Date): string {
  return formatter({ weekday: "long", month: "long", day: "numeric" }).format(date);
}

/** "Fri, Oct 24, 2026" */
export function formatFullDate(date: Date): string {
  return formatter({ weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(
    date
  );
}

/** "Oct" */
export function formatMonthShort(date: Date): string {
  return formatter({ month: "short" }).format(date);
}

/** "October", or "January 2027" when `withYear` */
export function formatMonthLong(date: Date, withYear = false): string {
  return formatter(withYear ? { month: "long", year: "numeric" } : { month: "long" }).format(date);
}

/** "24" */
export function formatDayOfMonth(date: Date): string {
  return formatter({ day: "numeric" }).format(date);
}

const NOT_DIGIT = /\P{Nd}/gu;

/** "24" in every language: only the digits of the day, without the "日" ja, zh and ko add */
export function formatDayNumber(date: Date): string {
  return formatDayOfMonth(date).replace(NOT_DIGIT, "") || String(date.getDate());
}

/** "6:00 PM" */
export function formatTimeOfDay(hour: number, minute: number): string {
  return formatter({ hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hour, minute));
}

/** "Nov 24, 6:05 PM" */
export function formatDateTime(date: Date): string {
  return formatter({ month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}
