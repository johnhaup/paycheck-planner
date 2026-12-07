import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useColors } from "@/hooks/useColors";
import { useGutters } from "@/hooks/useGutters";
import { useColumns } from "@/hooks/useColumns";
import { useLocale, useT } from "@/hooks/useLocale";
import { whatsNewDetails, whatsNewLines } from "@/services/whatsNew";
import { MEASUREMENTS } from "@/constants/measurements";
import { DIM_ON_PRESS } from "@/constants/press";
import type { PaletteColor } from "@/constants/palette";
import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppFormSection } from "@/components/AppFormSection";
import { AppColumns } from "@/components/AppColumns";

/**
 * Opened once by the root layout on the first launch after an update: this version's highlights, then
 * the rest of its changes behind Details (collapsed each time the sheet opens) when it has any.
 */
export default function WhatsNewScreen() {
  const router = useRouter();
  const colors = useColors();
  const gutters = useGutters();
  const bottomPadding = useBottomPadding();
  const t = useT();
  const { language } = useLocale();
  const { fontScale } = useWindowDimensions();
  const [expanded, setExpanded] = useState(false);

  const handleDone = useCallback(() => {
    router.back();
  }, [router]);

  const handleToggleDetails = useCallback(() => {
    setExpanded((value) => !value);
  }, []);

  const lines = useMemo(() => whatsNewLines(language), [language]);
  // Regular width (a foldable unfolded, tablets): the lines run down the first column, then the
  // second, with Details and Done under them, so no line crosses the fold
  const columns = useColumns();
  const split = columns ? Math.ceil(lines.length / 2) : lines.length;
  const details = useMemo(() => whatsNewDetails(language), [language]);
  const containerStyle = useMemo(() => ({ backgroundColor: colors.modalBackground }), [colors]);
  const contentStyle = useMemo(() => [styles.content, gutters, bottomPadding], [gutters, bottomPadding]);
  const detailsState = useMemo(() => ({ expanded }), [expanded]);

  return (
    <ScrollView
      style={containerStyle}
      contentContainerStyle={contentStyle}
      contentInsetAdjustmentBehavior="automatic"
    >
      <LayoutAnimationConfig skipEntering>
        <AppColumns
          first={<Bullets lines={lines.slice(0, split)} />}
          second={
            <>
              {split < lines.length ? <Bullets lines={lines.slice(split)} /> : null}
              {details.length > 0 ? (
                <>
                  <Pressable
                    style={DIM_ON_PRESS}
                    onPress={handleToggleDetails}
                    accessibilityRole="button"
                    accessibilityState={detailsState}
                    hitSlop={MEASUREMENTS.hitSlop}
                  >
                    <View style={styles.detailsRow}>
                      <AppText variant="bodyStrong" color="primary">
                        {t("whatsNew.details")}
                      </AppText>
                      <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={CHEVRON_SIZE * fontScale} color={colors.primary} />
                    </View>
                  </Pressable>
                  {expanded ? (
                    <AppFormSection>
                      <Bullets lines={details} color="textSecondary" />
                    </AppFormSection>
                  ) : null}
                </>
              ) : null}
              <AppFormSection>
                <AppButton title={t("common.done")} onPress={handleDone} style={styles.done} />
              </AppFormSection>
            </>
          }
        />
      </LayoutAnimationConfig>
    </ScrollView>
  );
}

interface BulletsProps {
  lines: string[];
  color?: PaletteColor;
}

function Bullets({ lines, color }: BulletsProps) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  // Level with the first line at every text size
  const dotStyle = useMemo(
    () => [styles.dot, { backgroundColor: colors.primary, marginTop: DOT_TOP * fontScale }],
    [colors, fontScale]
  );
  return (
    <View style={styles.lines}>
      {lines.map((line) => (
        <View key={line} style={styles.line}>
          <View style={dotStyle} />
          <AppText variant="body" color={color} style={styles.text}>
            {line}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const DOT_SIZE = 6;
const DOT_TOP = MEASUREMENTS.spacing.md + 1;
const CHEVRON_SIZE = 18;

const styles = StyleSheet.create({
  content: {
    paddingTop: MEASUREMENTS.spacing.lg,
    paddingBottom: MEASUREMENTS.spacing.bottom,
  },
  lines: {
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
  },
  text: {
    flex: 1,
  },
  detailsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.sm,
    paddingVertical: MEASUREMENTS.spacing.lg,
  },
  done: {
    marginTop: MEASUREMENTS.spacing.xl,
  },
});
