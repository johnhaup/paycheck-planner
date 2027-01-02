import { AppText } from "@/components/AppText";
import { useT } from "@/hooks/useLocale";
import { formatMonthDay } from "@/utils/dates";
import { formatDueDay, getDueDayInMonth, parseLocalDate } from "@/utils/payDates";
import { isOverdue } from "@/utils/isOverdue";

interface Props {
  dueDate?: string;
  dueDay?: number;
  payDate: string;
  showOverdue: boolean;
}

export function PaycheckDueLabel({ dueDate, dueDay, payDate, showOverdue }: Props) {
  const t = useT();
  const date = dueDate ? parseLocalDate(dueDate) : undefined;
  const paycheck = parseLocalDate(payDate);
  const label = date
    ? t("expenses.meta.due", { date: formatMonthDay(date) })
    : dueDay === undefined ? undefined : formatDueDay(dueDay, paycheck);
  const deadline = date ?? (dueDay === undefined
    ? undefined
    : new Date(paycheck.getFullYear(), paycheck.getMonth(), getDueDayInMonth(dueDay, paycheck)));

  if (!label) return null;

  return (
    <AppText variant="caption">
      {showOverdue && isOverdue(deadline) ? t("paychecks.overdueDueDate", { due: label }) : label}
    </AppText>
  );
}
