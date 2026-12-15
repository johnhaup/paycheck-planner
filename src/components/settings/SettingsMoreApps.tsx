import { useMemo } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/useColors";
import { useLocale, useT } from "@/hooks/useLocale";
import { FORWARD_CHEVRON } from "@/constants/direction";
import { MEASUREMENTS } from "@/constants/measurements";
import { highlightOnPress } from "@/constants/press";
import { AppText } from "@/components/AppText";
import { AppSectionHeader } from "@/components/AppSectionHeader";
import { moreApps, openMoreApp, type MoreApp } from "@johnhaup/app-kit/more-apps";

const ICON_SIZE = 44;

/** John's other apps on sale on this platform (the list lives in app-kit), each opening its store page. Nothing when there are none. */
export function SettingsMoreApps() {
  const t = useT();
  const { language } = useLocale();
  const apps = useMemo(() => moreApps({ exclude: "paycheck-planner", locale: language }), [language]);
  if (apps.length === 0) return null;
  return (
    <>
      <AppSectionHeader title={t("settings.moreApps")} />
      {apps.map((app) => (
        <MoreAppRow key={app.slug} app={app} />
      ))}
    </>
  );
}

function MoreAppRow({ app }: { app: MoreApp }) {
  const colors = useColors();
  const rowStyle = useMemo(
    () => highlightOnPress([styles.row, { backgroundColor: colors.cardBackgroundElevated }], colors.rowPressed),
    [colors]
  );
  const iconStyle = useMemo(() => [styles.icon, { borderColor: colors.border }], [colors]);
  return (
    <Pressable
      style={rowStyle}
      onPress={() => openMoreApp(app)}
      accessibilityRole="link"
      accessibilityLabel={`${app.name}, ${app.description}`}
    >
      <Image source={app.icon} style={iconStyle} accessibilityIgnoresInvertColors />
      <View style={styles.text}>
        <AppText variant="bodyStrong">{app.name}</AppText>
        <AppText variant="meta">{app.description}</AppText>
      </View>
      <Ionicons name={FORWARD_CHEVRON} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: MEASUREMENTS.spacing.md,
    padding: MEASUREMENTS.spacing.lg,
    borderRadius: MEASUREMENTS.radius.card,
    marginTop: MEASUREMENTS.spacing.base,
  },
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: MEASUREMENTS.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {
    flex: 1,
    gap: MEASUREMENTS.spacing.xs,
  },
});
