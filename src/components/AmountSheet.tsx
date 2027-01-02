import { BottomSheet, type BottomSheetRef, type SheetTheme } from "@johnhaup/app-kit/sheet";
import { useCallback, useMemo, useRef, type Ref } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  type TextInputInstance,
  View,
} from "react-native";
import { useT } from "@/hooks/useLocale";
import { useAccessibilityTextSize } from "@/hooks/useAccessibilityTextSize";
import { useColors } from "@/hooks/useColors";
import { MEASUREMENTS } from "@/constants/measurements";
import { ProBadge } from "@/components/ProBadge";
import { AppText } from "@/components/AppText";
import { AppWordWrapText } from "@/components/AppWordWrapText";
import { AppInput } from "@/components/AppInput";
import { AppButton } from "@/components/AppButton";

interface Props {
  sheetRef: Ref<BottomSheetRef>;
  onClosed: () => void;
  onCancel: () => void;
  title: string;
  subtitle: string;
  hint: string;
  amount: string;
  onChangeAmount: (amount: string) => void;
  onSave: () => void;
  /** Shown under Save when this paycheck has its own amount. */
  resetTitle?: string;
  onReset?: () => void;
  payment?: boolean;
  onUnlock?: () => void;
}

export function AmountSheet({
  sheetRef,
  onClosed,
  onCancel,
  title,
  subtitle,
  hint,
  amount,
  onChangeAmount,
  onSave,
  resetTitle,
  onReset,
  payment = false,
  onUnlock,
}: Props) {
  const t = useT();
  const largeText = useAccessibilityTextSize();
  const colors = useColors();

  const scrollRef = useRef<ScrollViewInstance>(null);
  const inputRef = useRef<TextInputInstance>(null);

  // Select the amount on open so the first digit replaces it. selectTextOnFocus
  // does nothing for an input autofocused inside a form sheet on iOS 27 (HAU-904):
  // the caret lands after the old amount. Selecting a frame after focus works.
  const selectAmount = useCallback(() => {
    requestAnimationFrame(() => inputRef.current?.setSelection(0, amount.length));
  }, [amount]);
  const layout = useRef({ viewport: 0, content: 0, inputY: 0 });

  // When the text does not fit, start with the input at the top of what is
  // visible instead of the title. Scrolls nowhere when everything fits.
  const showInput = useCallback(() => {
    const { viewport, content, inputY } = layout.current;
    const y = Math.max(0, Math.min(inputY, content - viewport));
    scrollRef.current?.scrollTo({ y, animated: false });
  }, []);

  const handleScrollLayout = useCallback(
    (e: LayoutChangeEvent) => {
      layout.current.viewport = e.nativeEvent.layout.height;
      showInput();
    },
    [showInput]
  );

  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => {
      layout.current.content = height;
      showInput();
    },
    [showInput]
  );

  const handleInputLayout = useCallback(
    (e: LayoutChangeEvent) => {
      layout.current.inputY = e.nativeEvent.layout.y;
      showInput();
    },
    [showInput]
  );

  const theme = useMemo<SheetTheme>(() => ({
    scrim: colors.shadow,
    scrimOpacity: 0.5,
    handleColor: colors.textMuted,
    surface: {
      backgroundColor: colors.modalBackground,
      borderTopLeftRadius: MEASUREMENTS.radius.card,
      borderTopRightRadius: MEASUREMENTS.radius.card,
    },
  }), [colors]);

  const footer = useMemo(() => (
    <View style={styles.actions}>
      <AppButton title={payment ? t("paymentPrompt.confirm") : t("common.save")} onPress={onSave} />
      {resetTitle && onReset ? (
        <AppButton title={resetTitle} variant="outline" onPress={onReset} />
      ) : null}
      <AppButton title={payment ? t("paymentPrompt.cancel") : t("common.cancel")} variant="quiet" onPress={onCancel} />
    </View>
  ), [payment, t, onSave, resetTitle, onReset, onCancel]);

  return (
    <BottomSheet inline={payment} animateIn={!payment} ref={sheetRef} theme={theme} footer={footer} onClosed={onClosed}>
      <ScrollView
        ref={scrollRef}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        onLayout={handleScrollLayout}
        onContentSizeChange={handleContentSizeChange}
        contentContainerStyle={styles.container}
      >
        <View style={styles.heading}>
          {largeText ? (
            <AppWordWrapText variant="title">{title}</AppWordWrapText>
          ) : (
            <AppText variant="title">{title}</AppText>
          )}
          <AppText variant="meta">{subtitle}</AppText>
        </View>
        {onUnlock ? (
          <Pressable accessibilityRole="button" onPress={onUnlock} style={styles.locked} onLayout={handleInputLayout}>
            <AppText variant="rowTitle">{amount}</AppText>
            <ProBadge />
          </Pressable>
        ) : (
          <AppInput
            accessibilityLabel={payment ? subtitle : undefined}
            ref={inputRef}
            value={amount}
            onChangeText={onChangeAmount}
            keyboardType="decimal-pad"
            autoFocus={!payment}
            onFocus={selectAmount}
            onLayout={handleInputLayout}
          />
        )}
        <AppText variant="caption" style={styles.hint}>
          {hint}
        </AppText>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  locked: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.md,
    minHeight: 48,
  },
  container: {
    paddingHorizontal: MEASUREMENTS.spacing.gutter,
    paddingVertical: MEASUREMENTS.spacing.lg,
  },
  heading: {
    gap: MEASUREMENTS.spacing.xs,
    marginBottom: MEASUREMENTS.spacing.lg,
  },
  hint: {
    marginTop: MEASUREMENTS.spacing.sm + 2,
  },
  actions: {
    gap: MEASUREMENTS.spacing.md,
    paddingHorizontal: MEASUREMENTS.spacing.gutter,
    paddingBottom: MEASUREMENTS.spacing.gutter,
  },
});
