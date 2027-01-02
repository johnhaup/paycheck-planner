import { differenceInCalendarDays } from "date-fns";

export function isOverdue(due: Date | undefined, today = new Date()): boolean {
  return due !== undefined && differenceInCalendarDays(due, today) < 0;
}
