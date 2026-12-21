import { useMemo } from "react";
import { useThemeStore } from "@/stores/themeStore";
import { useLocale } from "@/hooks/useLocale";
import { formatCompactMoney, formatMoney, splitMoney } from "@/utils/money";
import { readMoneyPattern, type MoneyPattern } from "@/utils/moneyPattern";

const PATTERNS = new Map<string, MoneyPattern>();

function patternFor(key: string, hide: boolean) {
  const id = key + hide;
  let pattern = PATTERNS.get(id);
  if (!pattern) {
    pattern = readMoneyPattern((amount) => formatMoney(amount, hide));
    PATTERNS.set(id, pattern);
  }
  return pattern;
}

/** Money formatters bound to the "Hide cents" setting and the active locale and currency. */
export function useMoneyFormat() {
  const hideCents = useThemeStore((s) => s.hideCents);
  const { localeTag, currency } = useLocale();

  return useMemo(
    () => ({
      pattern: patternFor(`${localeTag}|${currency}`, hideCents),
      wholePattern: patternFor(`${localeTag}|${currency}`, true),
      format: (amount: number) => formatMoney(amount, hideCents),
      split: (amount: number) => splitMoney(amount, hideCents),
      whole: (amount: number) => formatMoney(amount, true),
      compact: (amount: number) => formatCompactMoney(amount),
    }),
    [hideCents, localeTag, currency]
  );
}
