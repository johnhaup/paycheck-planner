import { useCallback, useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useColors } from "@/hooks/useColors";
import { useGutters } from "@/hooks/useGutters";
import { useLocale, useT } from "@/hooks/useLocale";
import { whatsNewLines } from "@/services/whatsNew";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";

/** Opened once by the root layout on the first launch after an update: this version's release notes. */
export default function WhatsNewScreen() {
  const router = useRouter();
  const colors = useColors();
  const gutters = useGutters();
  const bottomPadding = useBottomPadding();
  const t = useT();
  const { language } = useLocale();

  const handleDone = useCallback(() => {
    router.back();
  }, [router]);

  const lines = useMemo(() => whatsNewLines(language), [language]);
  const containerStyle = useMemo(() => ({ backgroundColor: colors.modalBackground }), [colors]);
  const contentStyle = useMemo(() => [styles.content, gutters, bottomPadding], [gutters, bottomPadding]);
  const dotStyle = useMemo(() => [styles.dot, { backgroundColor: colors.primary }], [colors]);

  return (
    <ScrollView
      style={containerStyle}
      contentContainerStyle={contentStyle}
      contentInsetAdjustmentBehavior="automatic"
    >
      {lines.map((line) => (
        <View key={line} style={styles.line}>
          <View style={dotStyle} />
          <AppText variant="body" style={styles.text}>
            {line}
          </AppText>
        </View>
      ))}
      <AppButton title={t("common.done")} onPress={handleDone} style={styles.done} />
    </ScrollView>
  );
}

const DOT_SIZE = 6;

const styles = StyleSheet.create({
  content: {
    paddingTop: MEASUREMENTS.spacing.lg,
    paddingBottom: MEASUREMENTS.spacing.bottom,
    gap: MEASUREMENTS.spacing.base,
  },
  line: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: MEASUREMENTS.spacing.base,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    marginTop: MEASUREMENTS.spacing.md + 1,
  },
  text: {
    flex: 1,
  },
  done: {
    marginTop: MEASUREMENTS.spacing.xl,
  },
});
