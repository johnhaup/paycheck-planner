import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View, type HostInstance, type ScrollViewInstance } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useIsFocused, useNavigation, useRouter } from "expo-router";
import { Tour, useTourTarget, type TourStep } from "@johnhaup/app-kit/tour";
import { useSQLiteContext } from "expo-sqlite";
import { toast } from "@/utils/toast";
import { useStore } from "@/store";
import { stampBudget } from "@/db/budget";
import { restoreProPurchases } from "@/services/pro";
import { useGutters } from "@/hooks/useGutters";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useSafeAreaFrame } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { AppFormSection } from "@/components/AppFormSection";
import { AppColumns } from "@/components/AppColumns";
import { useLocale, useT } from "@/hooks/useLocale";
import { useThemeStore, ThemeMode } from "@/stores/themeStore";
import { useTourStore } from "@/stores/tourStore";
import { useTourLabels } from "@/hooks/useTourConfig";
import { useColumns } from "@/hooks/useColumns";
import { useLocaleStore, SYSTEM } from "@/stores/localeStore";
import { REMINDER_OFFSETS, useNotificationStore, type ReminderOffset } from "@/stores/notificationStore";
import { LANGUAGES } from "@/localization/languages";
import { requestReminderPermission } from "@/utils/paydayReminders";
import { pickBackup, shareBackup, shareExpensesCsv } from "@/utils/backup";
import { withUndo } from "@/utils/undo";
import { confirmDestructive, tell } from "@/services/ask";
import { eraseAllData } from "@/utils/erase";
import {
  APP_BUILD,
  APP_VERSION,
  openNotificationSettings,
  openReviewPage,
  openSupportMail,
  openWebPage,
  shareApp,
} from "@/utils/links";
import { PRIVACY_URL, TERMS_URL, versionName } from "@/utils/appInfo";
import { useNotificationsDenied } from "@/hooks/useNotificationsDenied";
import { DIM_ON_PRESS } from "@/constants/press";
import { MEASUREMENTS } from "@/constants/measurements";
import { AppText } from "@/components/AppText";
import { AppChip } from "@/components/AppChip";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppSectionHeader } from "@/components/AppSectionHeader";
import { AppSegmentedControl, type SegmentOption } from "@/components/AppSegmentedControl";
import { ThemeScheduleFields } from "@/components/settings/ThemeScheduleFields";
import { SettingsToggleRow } from "@/components/settings/SettingsToggleRow";
import { SettingsLinkRow } from "@/components/settings/SettingsLinkRow";
import { SettingsSyncSection } from "@/components/settings/SettingsSyncSection";
import { SettingsMoreApps } from "@/components/settings/SettingsMoreApps";
import { useProGate } from "@/hooks/useProGate";
import { toastError } from "@/utils/toastError";
import { useScrollKeptOnResize } from "@/hooks/useScrollKeptOnResize";
import { hapticSuccess, hapticWarning } from "@/utils/haptics";

export default function SettingsScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const colors = useColors();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const remindersRef = useRef<HostInstance>(null);
  const unpaidRef = useRef<HostInstance>(null);
  const restoreRef = useRef<HostInstance>(null);
  const eraseRef = useRef<HostInstance>(null);
  const keptScroll = useScrollKeptOnResize(scrollRef);
  const gutters = useGutters();
  const bottomPadding = useBottomPadding();
  const contentStyle = useMemo(
    () => [styles.content, gutters, bottomPadding],
    [gutters, bottomPadding]
  );
  const t = useT();
  const { currency } = useLocale();
  const themeMode = useThemeStore((s) => s.themeMode);
  const setThemeMode = useThemeStore((s) => s.setThemeMode);
  const askAfterLink = useThemeStore((s) => s.askToMarkPaidAfterLink);
  const setAskAfterLink = useThemeStore((s) => s.setAskToMarkPaidAfterLink);
  const autoMarkPaid = useThemeStore((s) => s.autoMarkPaidOnLinkTap);
  const setAutoMarkPaid = useThemeStore((s) => s.setAutoMarkPaidOnLinkTap);
  const hideCents = useThemeStore((s) => s.hideCents);
  const setHideCents = useThemeStore((s) => s.setHideCents);
  const showWhatsNew = useThemeStore((s) => s.showWhatsNew);
  const setShowWhatsNew = useThemeStore((s) => s.setShowWhatsNew);
  const languageSetting = useLocaleStore((s) => s.language);
  const currencySetting = useLocaleStore((s) => s.currency);
  const remindersEnabled = useNotificationStore((s) => s.enabled);
  const setRemindersEnabled = useNotificationStore((s) => s.setEnabled);
  const unpaidEnabled = useNotificationStore((s) => s.unpaidEnabled);
  const setUnpaidEnabled = useNotificationStore((s) => s.setUnpaidEnabled);
  const daysBefore = useNotificationStore((s) => s.daysBefore);
  const setDaysBefore = useNotificationStore((s) => s.setDaysBefore);
  const hour = useNotificationStore((s) => s.hour);
  const minute = useNotificationStore((s) => s.minute);
  const setTime = useNotificationStore((s) => s.setTime);
  // Reminders and CSV export are Pro; a reminder already switched on keeps working and can be turned off
  const { isPro, locked, gate, openPaywall } = useProGate();
  const { denied: notificationsDenied, refresh: refreshNotificationsDenied } = useNotificationsDenied();

  // The Settings tour (#260), the first time Settings opens. It waits until the modal is fully up, or the
  // card would show on the sliding sheet; the root stack's "settings" route emits transitionEnd.
  const settingsSeen = useTourStore((s) => s.settingsSeen);
  const finishSettings = useTourStore((s) => s.finishSettings);
  const resetTours = useTourStore((s) => s.resetTours);
  const isFocused = useIsFocused();
  const navigation = useNavigation();
  const [presented, setPresented] = useState(false);
  // Show tips again closes Settings: its own tour must not start in the closing sheet
  const [leaving, setLeaving] = useState(false);
  const tourLabels = useTourLabels();
  const notificationsTarget = useTourTarget("settingsNotifications");
  const appearanceTarget = useTourTarget("settingsAppearance");
  const syncTarget = useTourTarget("settingsSync");
  const dataTarget = useTourTarget("settingsData");
  const columns = useColumns();
  const { width: frameWidth } = useSafeAreaFrame();

  const handleOpenLanguage = useCallback(() => {
    router.push("/language");
  }, [router]);

  const handleOpenCurrency = useCallback(() => {
    router.push("/currency");
  }, [router]);

  const handleRequestFeature = useCallback(() => {
    router.push("/feature-request");
  }, [router]);

  const handleToggleReminders = useCallback(
    async (value: boolean) => {
      if (value && locked) {
        openPaywall();
        return;
      }
      if (!value) {
        setRemindersEnabled(false);
        return;
      }
      const granted = await requestReminderPermission();
      refreshNotificationsDenied();
      if (granted) {
        setRemindersEnabled(true);
        toast.success(t("toasts.remindersOn"));
      } else {
        hapticWarning();
        tell(t("settings.permissionDeniedTitle"), t("settings.permissionDeniedBody"), { returnFocus: remindersRef });
      }
    },
    [setRemindersEnabled, locked, openPaywall, t, refreshNotificationsDenied]
  );

  const handleToggleUnpaid = useCallback(
    async (value: boolean) => {
      if (value && locked) {
        openPaywall();
        return;
      }
      if (!value) {
        setUnpaidEnabled(false);
        return;
      }
      const granted = await requestReminderPermission();
      refreshNotificationsDenied();
      if (granted) {
        setUnpaidEnabled(true);
        toast.success(t("toasts.unpaidOn"));
      } else {
        hapticWarning();
        tell(t("settings.permissionDeniedTitle"), t("settings.permissionDeniedBody"), { returnFocus: unpaidRef });
      }
    },
    [setUnpaidEnabled, locked, openPaywall, t, refreshNotificationsDenied]
  );

  const handleBackup = useCallback(() => {
    const { incomeSources, expenses, assignments, paycheckOverrides } = useStore.getState();
    shareBackup({ incomeSources, expenses, assignments, paycheckOverrides }).catch(() => {});
  }, []);

  const handleExportCsv = useMemo(
    () =>
      gate(() => {
        const { expenses, incomeSources } = useStore.getState();
        shareExpensesCsv(expenses, incomeSources).catch(() => {});
      }),
    [gate]
  );

  const handleRestore = useCallback(async () => {
    const result = await pickBackup();
    if (result.status === "canceled") return;
    if (result.status === "invalid") {
      // A sheet, not a toast: a toast raised while the system picker is still closing never draws
      hapticWarning();
      tell(t("settings.data.invalidBackup"), undefined, { returnFocus: restoreRef });
      return;
    }
    const restore = await confirmDestructive(
      t("settings.data.restoreTitle"),
      t("settings.data.restoreBody"),
      t("settings.data.restoreConfirm"),
      { returnFocus: restoreRef }
    );
    if (!restore) return;
    // Stamped, or rows the restore left unchanged could lose to an older copy from another device
    withUndo(
      t("toasts.restored"),
      () => {
        useStore.setState(result.data);
        stampBudget(db);
      },
      undefined,
      restoreRef
    );
  }, [db, t]);

  const handleErase = useCallback(async () => {
    const erase = await confirmDestructive(
      t("settings.data.eraseTitle"),
      t("settings.data.eraseBody", { cloud: Platform.OS === "ios" ? "iCloud" : "Google Drive" }),
      t("common.delete"),
      { returnFocus: eraseRef }
    );
    if (erase) eraseAllData(eraseRef);
  }, [t]);

  const handleRestorePurchases = useCallback(async () => {
    try {
      if (await restoreProPurchases()) {
        hapticSuccess();
        toast.success(t("pro.restored"));
      } else {
        hapticWarning();
        toast(t("pro.nothingToRestore"));
      }
    } catch {
      toastError(t("pro.priceUnavailable"));
    }
  }, [t]);

  const handleShowTips = useCallback(() => {
    hapticSuccess();
    setLeaving(true);
    resetTours();
    router.back();
  }, [resetTours, router]);

  const handlePrivacy = useCallback(() => openWebPage(PRIVACY_URL), []);
  const handleTerms = useCallback(() => openWebPage(TERMS_URL), []);

  const handleCopyVersion = useCallback(() => {
    Clipboard.setStringAsync(versionName(APP_VERSION, APP_BUILD)).then(() => {
      hapticSuccess();
      // Android 13+ confirms a copy itself with the copied text; a toast of ours would say it twice
      if (Platform.OS === "android" && Number(Platform.Version) >= 33) return;
      toast.success(t("toasts.versionCopied"));
    }, () => {});
  }, [t]);

  const handleTimeChange = useCallback(
    (date: Date) => {
      setTime(date.getHours(), date.getMinutes());
    },
    [setTime]
  );

  const themeOptions = useMemo<SegmentOption<ThemeMode>[]>(
    () => [
      { value: "light", label: t("settings.light") },
      { value: "dark", label: t("settings.dark") },
      { value: "system", label: t("settings.system") },
      { value: "scheduled", label: t("settings.scheduled") },
    ],
    [t]
  );

  const offsetLabels = useMemo(
    () =>
      REMINDER_OFFSETS.map((offset) => ({
        value: offset,
        label:
          offset === 0
            ? t("settings.offsets.dayOf")
            : offset === 1
              ? t("settings.offsets.dayBefore")
              : offset === 7
                ? t("settings.offsets.weekBefore")
                : t("settings.offsets.daysBefore", { count: offset }),
      })),
    [t]
  );

  const languageValue = useMemo(
    () =>
      languageSetting === SYSTEM
        ? t("common.systemDefault")
        : LANGUAGES.find((l) => l.code === languageSetting)?.nativeName ?? languageSetting,
    [languageSetting, t]
  );

  const currencyValue = currencySetting === SYSTEM ? `${t("common.systemDefault")} · ${currency}` : currency;

  const reminderTime = useMemo(() => new Date(2000, 0, 1, hour, minute), [hour, minute]);

  // In screen order, so the light only moves down
  const tourSteps = useMemo<TourStep[]>(
    () => [
      { target: "settingsNotifications", body: t("tour.settings.notifications") },
      { target: "settingsAppearance", body: t("tour.settings.appearance") },
      { target: "settingsSync", body: t("tour.settings.sync") },
      { target: "settingsData", body: t("tour.settings.data") },
    ],
    [t]
  );

  useEffect(
    () =>
      navigation.getParent()?.addListener("transitionEnd" as never, (e: { data?: { closing?: boolean } }) => {
        if (!e.data?.closing) setPresented(true);
      }),
    [navigation]
  );

  const containerStyle = useMemo(() => ({ backgroundColor: colors.modalBackground }), [colors]);

  return (
    <ScrollView
      ref={scrollRef}
      {...keptScroll}
      style={containerStyle}
      contentContainerStyle={contentStyle}
      contentInsetAdjustmentBehavior="automatic"
    >
      <LayoutAnimationConfig skipEntering>
        <AppColumns
          first={
            <>
              <SettingsLinkRow
                label={t("pro.title")}
                value={t(isPro ? "pro.unlocked" : "pro.oneTime")}
                onPress={openPaywall}
              />

              <View {...notificationsTarget}>
              <AppSectionHeader title={t("settings.notifications")} />
              <SettingsToggleRow
                label={t("settings.paydayReminder")}
                hint={t("settings.paydayReminderHint")}
                value={remindersEnabled}
                onValueChange={handleToggleReminders}
                pro={locked && !remindersEnabled}
                testID="payday-reminder-switch"
                ref={remindersRef}
              />
              {remindersEnabled ? (
                <AppFormSection>
                  <AppText variant="section" style={styles.label}>{t("settings.remindWhen")}</AppText>
                  <View style={styles.chipRow}>
                    {offsetLabels.map((option) => (
                      <AppChip<ReminderOffset>
                        key={option.value}
                        label={option.label}
                        value={option.value}
                        selected={daysBefore === option.value}
                        onSelect={setDaysBefore}
                      />
                    ))}
                  </View>
                </AppFormSection>
              ) : null}
              {/* The rows under a reminder's options spring to their new place as the options come and go */}
              <AppFormSection>
                <SettingsToggleRow
                  label={t("settings.unpaidReminder")}
                  hint={t("settings.unpaidReminderHint")}
                  value={unpaidEnabled}
                  onValueChange={handleToggleUnpaid}
                  pro={locked && !unpaidEnabled}
                  ref={unpaidRef}
                />
              </AppFormSection>
              </View>
              {remindersEnabled || unpaidEnabled ? (
                <AppFormSection>
                  <AppText variant="section" style={styles.label}>{t("settings.remindTime")}</AppText>
                  <AppDatePicker mode="time" value={reminderTime} onChange={handleTimeChange} />
                </AppFormSection>
              ) : null}
              {notificationsDenied ? (
                <AppFormSection>
                  <SettingsLinkRow label={t("settings.notificationSettings")} onPress={openNotificationSettings} />
                  <AppText variant="caption" style={styles.hint}>
                    {t("settings.permissionDeniedBody")}
                  </AppText>
                </AppFormSection>
              ) : null}

              <AppFormSection>
                <AppSectionHeader title={t("settings.behavior")} />
                <SettingsToggleRow
                  label={t("settings.autoMarkPaid")}
                  hint={t("settings.autoMarkPaidHint")}
                  value={autoMarkPaid}
                  onValueChange={setAutoMarkPaid}
                />
                <SettingsToggleRow
                  label={t("settings.askAfterLink")}
                  hint={t("settings.askAfterLinkHint")}
                  value={askAfterLink}
                  onValueChange={setAskAfterLink}
                  testID={askAfterLink ? "askAfterLink-on" : "askAfterLink-off"}
                />
                <SettingsLinkRow label={t("settings.currency")} value={currencyValue} onPress={handleOpenCurrency} />

                <View {...appearanceTarget}>
                  <AppSectionHeader title={t("settings.appearance")} />
                  <AppSegmentedControl options={themeOptions} value={themeMode} onChange={setThemeMode} />
                  {themeMode === "scheduled" ? <ThemeScheduleFields /> : null}
                  <SettingsToggleRow
                    label={t("settings.hideCents")}
                    hint={t("settings.hideCentsHint")}
                    value={hideCents}
                    onValueChange={setHideCents}
                  />
                </View>
                <SettingsLinkRow label={t("settings.language")} value={languageValue} onPress={handleOpenLanguage} />
              </AppFormSection>
            </>
          }
          second={
            <AppFormSection>
              <AppSectionHeader title={t("settings.data.title")} />
              <View {...syncTarget}>
                <SettingsSyncSection />
              </View>
              <View {...dataTarget}>
                <SettingsLinkRow label={t("settings.data.backup")} onPress={handleBackup} />
                <SettingsLinkRow ref={restoreRef} label={t("settings.data.restore")} onPress={handleRestore} />
                <SettingsLinkRow label={t("settings.data.exportCsv")} onPress={handleExportCsv} pro={locked} />
              </View>
              <SettingsLinkRow ref={eraseRef} label={t("settings.data.erase")} destructive onPress={handleErase} />
              <AppText variant="caption" style={styles.hint}>
                {t("settings.data.hint")}
              </AppText>

              <AppSectionHeader title={t("settings.helpFeedback")} />
              <SettingsLinkRow label={t("settings.contactSupport")} onPress={openSupportMail} />
              <SettingsLinkRow label={t("featureRequest.title")} onPress={handleRequestFeature} />
              <SettingsLinkRow label={t("settings.rate")} onPress={openReviewPage} />
              <SettingsLinkRow label={t("settings.share")} onPress={shareApp} />
              <SettingsLinkRow label={t("settings.showTipsAgain")} onPress={handleShowTips} />
              <SettingsToggleRow label={t("settings.showWhatsNew")} value={showWhatsNew} onValueChange={setShowWhatsNew} />

              <AppSectionHeader title={t("settings.about")} />
              <SettingsLinkRow label={t("pro.restore")} onPress={handleRestorePurchases} />
              <SettingsLinkRow label={t("settings.privacy")} onPress={handlePrivacy} />
              {Platform.OS === "ios" ? <SettingsLinkRow label={t("settings.terms")} onPress={handleTerms} /> : null}
              <SettingsMoreApps />

              <Pressable style={DIM_ON_PRESS} onPress={handleCopyVersion} accessibilityRole="button">
                <AppText variant="caption" center style={styles.version}>
                  {t("settings.version", { version: APP_VERSION, build: APP_BUILD })}
                </AppText>
              </Pressable>
            </AppFormSection>
          }
        />
      </LayoutAnimationConfig>
      <Tour
        id="settings"
        steps={tourSteps}
        labels={tourLabels}
        seen={settingsSeen}
        enabled={presented && isFocused && !leaving}
        onFinish={finishSettings}
        scrollRef={scrollRef}
        // Two columns: the card keeps to one side of the fold
        avoidX={columns ? frameWidth / 2 : undefined}
        // Large text beside a tall target: the card covers part of the cutout rather than scrolling its text
        overlapCutout
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: MEASUREMENTS.spacing.bottom,
  },
  label: {
    marginBottom: MEASUREMENTS.spacing.sm + 2,
    marginTop: MEASUREMENTS.spacing.lg,
  },
  hint: {
    marginTop: MEASUREMENTS.spacing.md,
    paddingHorizontal: MEASUREMENTS.spacing.xs,
  },
  version: {
    marginTop: MEASUREMENTS.spacing.section,
    paddingVertical: MEASUREMENTS.spacing.md,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: MEASUREMENTS.spacing.md,
  },
});
