import { useCallback, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useRouter } from "expo-router";
import { toast } from "@/utils/toast";
import { useLocale, useT } from "@/hooks/useLocale";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useKeyboardSheetStyle } from "@/hooks/useKeyboardSheetStyle";
import { sendFeatureRequest } from "@/services/featureRequest";
import {
  canSendFeatureRequest,
  FEATURE_REQUEST_MAX,
  type FeatureRequestResult,
} from "@/utils/featureRequest";
import { hapticSuccess, hapticWarning } from "@/utils/haptics";
import { MEASUREMENTS } from "@/constants/measurements";
import type { TranslationKey } from "@/localization/i18n";
import { AppText } from "@/components/AppText";
import { AppInput } from "@/components/AppInput";
import { AppButton } from "@/components/AppButton";
import { AppFloatingBar, useFloatingBar } from "@/components/AppFloatingBar";

/** The count shows once the text is this close to the limit. */
const COUNT_FROM = FEATURE_REQUEST_MAX - 200;
const INPUT_LINES_HEIGHT = 120;

const ERRORS: Record<Exclude<FeatureRequestResult, "sent">, TranslationKey> = {
  invalid: "featureRequest.invalid",
  rateLimited: "featureRequest.rateLimited",
  failed: "featureRequest.failed",
};

/**
 * "Request a feature" from Settings: a fit-to-contents form sheet capped, like AmountSheet, to the
 * space above the keyboard so Send stays visible; the text scrolls under it. A failed send keeps the
 * text and says why under the field. While a send is in flight Send shows a spinner and ignores taps.
 */
export default function FeatureRequestScreen() {
  const router = useRouter();
  const t = useT();
  const { localeTag } = useLocale();
  const { fontScale } = useWindowDimensions();
  const sheetStyle = useKeyboardSheetStyle();
  const bar = useFloatingBar();
  const bottomPadding = useBottomPadding();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<TranslationKey>();
  const scrollRef = useRef<ScrollViewInstance>(null);

  // When the text does not fit above the keyboard (large text sizes), keep the end in view: the
  // field, its message and the count, rather than the title. Scrolls nowhere when everything fits.
  const showEnd = useCallback(() => {
    scrollRef.current?.scrollToEnd({ animated: false });
  }, []);

  const handleChangeText = useCallback((value: string) => {
    setText(value);
    setError(undefined);
  }, []);

  const handleSend = useCallback(async () => {
    setSending(true);
    const result = await sendFeatureRequest(text, localeTag);
    setSending(false);
    if (result === "sent") {
      hapticSuccess();
      toast.success(t("featureRequest.thanks"));
      router.back();
      return;
    }
    hapticWarning();
    setError(ERRORS[result]);
  }, [text, localeTag, t, router]);

  const containerStyle = useMemo(() => [styles.container, sheetStyle], [sheetStyle]);
  const barStyle = useMemo(() => [styles.actions, bottomPadding], [bottomPadding]);

  // A few lines at any text size; longer text scrolls inside the field
  const inputStyle = useMemo(
    () => [styles.input, { height: INPUT_LINES_HEIGHT * Math.min(fontScale, 2) }],
    [fontScale]
  );

  return (
    // Never flattened, and an empty view ahead of the ScrollView: see AmountSheet
    <View style={containerStyle} collapsable={false}>
      <View collapsable={false} />
      <ScrollView
        ref={scrollRef}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        onLayout={showEnd}
        onContentSizeChange={showEnd}
        contentContainerStyle={bar.contentPadding}
        scrollIndicatorInsets={bar.scrollIndicatorInsets}
      >
        <View style={styles.heading}>
          <AppText variant="title" accessibilityRole="header">
            {t("featureRequest.title")}
          </AppText>
          <AppText variant="meta">{t("featureRequest.hint")}</AppText>
        </View>
        <AppInput
          value={text}
          onChangeText={handleChangeText}
          placeholder={t("featureRequest.placeholder")}
          accessibilityLabel={t("featureRequest.title")}
          multiline
          maxLength={FEATURE_REQUEST_MAX}
          autoFocus
          textAlignVertical="top"
          style={inputStyle}
          error={error ? t(error) : undefined}
        />
        {text.length >= COUNT_FROM ? (
          <AppText variant="caption" style={styles.count}>
            {t("featureRequest.count", { used: text.length, max: FEATURE_REQUEST_MAX })}
          </AppText>
        ) : null}
      </ScrollView>
      <AppFloatingBar onLayout={bar.onLayout} contentStyle={barStyle}>
        <AppButton
          title={t("featureRequest.send")}
          onPress={handleSend}
          disabled={!canSendFeatureRequest(text)}
          loading={sending}
        />
      </AppFloatingBar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: MEASUREMENTS.spacing.gutter,
    paddingTop: MEASUREMENTS.spacing.xxl,
  },
  heading: {
    gap: MEASUREMENTS.spacing.xs,
    marginBottom: MEASUREMENTS.spacing.lg,
  },
  input: {
    paddingTop: MEASUREMENTS.spacing.base + 2,
  },
  count: {
    marginTop: MEASUREMENTS.spacing.sm,
    alignSelf: "flex-end",
  },
  actions: {
    paddingHorizontal: MEASUREMENTS.spacing.gutter,
    paddingBottom: MEASUREMENTS.spacing.gutter,
  },
});
