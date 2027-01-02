import type { BottomSheetRef } from "@johnhaup/app-kit/sheet";
import { useCallback, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStore } from "@/store";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { useT } from "@/hooks/useLocale";
import { AmountSheet } from "@/components/AmountSheet";
import { InvalidLink } from "@/components/InvalidLink";
import { isLocalDate, parseLocalDate } from "@/utils/payDates";
import { formatShortDate } from "@/utils/dates";
import { toastError } from "@/utils/toastError";
import { hapticSuccess } from "@/utils/haptics";
import { useWriteOnClose } from "@/hooks/useWriteOnClose";
import { parseAmount } from "@/utils/parseAmount";
import { amountDecimal, amountText, currencyDecimals } from "@/utils/money";

export default function PaycheckAmountScreen() {
  const router = useRouter();
  const sheetRef = useRef<BottomSheetRef>(null);
  const { format: formatMoney } = useMoneyFormat();
  const t = useT();
  const { payDate, sourceId } = useLocalSearchParams<{ payDate: string; sourceId: string }>();
  const source = useStore((s) => s.incomeSources.find((e) => e.id === sourceId));
  const override = useStore((s) =>
    s.paycheckOverrides.find((o) => o.sourceId === sourceId && o.payDate === payDate)
  );
  const setPaycheckAmount = useStore((s) => s.setPaycheckAmount);
  const writeOnClose = useWriteOnClose();
  const [amount, setAmount] = useState(() =>
    amountText(override?.payAmount ?? source?.payAmount)
  );

  const handleClosed = useCallback(() => router.back(), [router]);
  const handleCancel = useCallback(() => sheetRef.current?.close(), []);

  const handleSave = useCallback(() => {
    const parsed = parseAmount(amount, currencyDecimals(), amountDecimal());
    if (isNaN(parsed) || parsed < 0) {
      toastError(t("payAmountSheet.invalidAmount"));
      return;
    }
    writeOnClose(() =>
      setPaycheckAmount(sourceId, payDate, parsed === source?.payAmount ? undefined : parsed)
    );
    hapticSuccess();
    sheetRef.current?.close();
  }, [amount, writeOnClose, setPaycheckAmount, sourceId, payDate, source, t]);

  const handleReset = useCallback(() => {
    writeOnClose(() => setPaycheckAmount(sourceId, payDate, undefined));
    hapticSuccess();
    sheetRef.current?.close();
  }, [writeOnClose, setPaycheckAmount, sourceId, payDate]);

  // Nothing in the app opens this sheet without a paycheck: a link from outside is ignored (#523)
  if (!source || !isLocalDate(payDate)) {
    return <InvalidLink />;
  }

  return (
    <AmountSheet
      sheetRef={sheetRef}
      onClosed={handleClosed}
      onCancel={handleCancel}
      title={source.name}
      subtitle={t("payAmountSheet.subtitle", { date: formatShortDate(parseLocalDate(payDate)) })}
      hint={t("payAmountSheet.hint", { amount: formatMoney(source.payAmount) })}
      amount={amount}
      onChangeAmount={setAmount}
      onSave={handleSave}
      resetTitle={override ? t("payAmountSheet.useDefault") : undefined}
      onReset={handleReset}
    />
  );
}
