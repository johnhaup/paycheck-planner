import { useCallback, useMemo } from "react";
import { Platform, Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { useStore } from "@/store";
import { useT } from "@/hooks/useLocale";
import { t as translate } from "@/localization/i18n";
import { FONT_FAMILY } from "@/constants/font";
import { getPaycheckBills } from "@/utils/paycheckBills";
import { usePaycheckBills } from "@/hooks/usePaycheckBills";
import { MEASUREMENTS } from "@/constants/measurements";
import { dimOnPress } from "@/constants/press";
import { AppText } from "@/components/AppText";
import { UNDO_TOAST_MS, withUndo } from "@/utils/undo";
import { arePaidOnPaycheck, askForReview } from "@/services/reviewPrompt";

// "Mark all paid" is 33 characters in Malayalam and took two-thirds of the
// navigation bar, leaving no room for the title. The button gets at most this
// share of the bar; a longer translation shrinks to fit, then truncates.
const HEADER_BUTTON_MAX_WIDTH_RATIO = 0.4;
// Share of the summary row, so a long translation (German, Malayalam) cannot squeeze the payee and date
const EMBEDDED_BUTTON_MAX_WIDTH = "40%";
const HEADER_BUTTON_MIN_FONT_SCALE = 0.7;
// The navigation bar's button pill has a fixed height and shares the bar with
// Back and the title, neither of which scales, so its text does not either
const HEADER_MAX_FONT_MULTIPLIER = 1;

interface Props {
  payDate: string;
  sourceId: string;
  /** In the Pay date summary beside the Paychecks list, where it shrinks with the row, instead of the navigation bar */
  embedded?: boolean;
}

function markAllPaid(unpaidExpenseIds: string[], payDate: string, sourceId: string) {
  const { markPaid } = useStore.getState();
  withUndo(translate("toasts.markedAllPaid"), () => markPaid(unpaidExpenseIds, payDate, sourceId));
  // After the Undo toast is gone: the sheet would cover Undo, and an Undo cancels the ask
  askForReview("paycheck-paid", () => arePaidOnPaycheck(unpaidExpenseIds, payDate, sourceId), UNDO_TOAST_MS + 500);
}

/**
 * The Pay date screen's navigation bar options, with "Mark all paid" when `show`.
 * iOS 27 turns a tap anywhere on the navigation bar into scroll to top, and a React view in
 * `headerRight` does not stop it (HAU-868, #313), so on iOS the button is a native bar button item.
 */
export function markAllPaidHeaderOptions(payDate: string, sourceId: string, show: boolean, color: string) {
  if (Platform.OS !== "ios") {
    return {
      headerRight: show
        ? function PayDateHeaderRight() {
            return <MarkAllPaidButton payDate={payDate} sourceId={sourceId} />;
          }
        : undefined,
    };
  }
  return {
    unstable_headerRightItems: show
      ? () => [
          {
            type: "button" as const,
            label: translate("payDate.markAllPaid"),
            labelStyle: { fontFamily: FONT_FAMILY, fontWeight: "600", fontSize: MEASUREMENTS.font.body, color },
            tintColor: color,
            onPress: () =>
              markAllPaid(getPaycheckBills(useStore.getState(), payDate, sourceId).unpaidExpenseIds, payDate, sourceId),
          },
        ]
      : undefined,
  };
}

/** Marks every unpaid bill on one paycheck paid, with Undo. Renders nothing when none is unpaid. */
export function MarkAllPaidButton({ payDate, sourceId, embedded }: Props) {
  const t = useT();
  const { unpaidExpenseIds } = usePaycheckBills(payDate, sourceId);
  const { width: windowWidth } = useWindowDimensions();

  const handlePress = useCallback(
    () => markAllPaid(unpaidExpenseIds, payDate, sourceId),
    [unpaidExpenseIds, payDate, sourceId]
  );

  const textStyle = useMemo(
    () => (embedded ? styles.embeddedButtonText : { maxWidth: windowWidth * HEADER_BUTTON_MAX_WIDTH_RATIO }),
    [embedded, windowWidth]
  );

  if (unpaidExpenseIds.length === 0) return null;

  return (
    <Pressable
      style={embedded ? EMBEDDED_BUTTON_STYLE : HEADER_BUTTON_STYLE}
      onPress={handlePress}
      hitSlop={MEASUREMENTS.hitSlop}
      accessibilityRole="button"
    >
      <AppText
        variant="bodyStrong"
        color="primaryText"
        numberOfLines={embedded ? 2 : 1}
        adjustsFontSizeToFit
        minimumFontScale={HEADER_BUTTON_MIN_FONT_SCALE}
        maxFontSizeMultiplier={HEADER_MAX_FONT_MULTIPLIER}
        style={textStyle}
      >
        {t("payDate.markAllPaid")}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // iOS wraps a custom bar button in a glass pill hugging its content; this gives the text the
  // same side padding inside it as UIKit's own Back button.
  headerButton: {
    paddingHorizontal: MEASUREMENTS.spacing.base,
  },
  embeddedButton: {
    flexShrink: 1,
    maxWidth: EMBEDDED_BUTTON_MAX_WIDTH,
  },
  embeddedButtonText: {
    flexShrink: 1,
    textAlign: "center",
  },
});

const HEADER_BUTTON_STYLE = dimOnPress(styles.headerButton);
const EMBEDDED_BUTTON_STYLE = dimOnPress(styles.embeddedButton);
