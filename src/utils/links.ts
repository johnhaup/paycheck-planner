import { Alert, Linking, Platform, Share } from "react-native";
import * as Application from "expo-application";
import * as StoreReview from "expo-store-review";
import * as WebBrowser from "expo-web-browser";
import { t } from "@/localization/i18n";
import { SUPPORT_EMAIL, supportMailUrl } from "@/utils/appInfo";

// A host with a dot and a letters-only top-level domain, optional port, then a path, query or fragment
const WEB_ADDRESS = /^[^\s/?#:@]+\.[a-z]{2,}\.?(:\d+)?([/?#]\S*)?$/i;
const SCHEME = /^([a-z][a-z0-9+.-]*):(\S+)$/i;

/**
 * Trim and add https:// when the user typed a bare domain like "citypower.com/pay".
 * Undefined for empty text and for text that cannot be a link ("pay online"). Other schemes
 * (tel:, mailto:, app links) are kept as typed.
 */
export function normalizeLink(link: string): string | undefined {
  const trimmed = link.trim();
  if (WEB_ADDRESS.test(trimmed)) return `https://${trimmed}`;
  const scheme = SCHEME.exec(trimmed);
  if (!scheme) return undefined;
  if (/^https?$/i.test(scheme[1])) {
    return /^\/\//.test(scheme[2]) && WEB_ADDRESS.test(scheme[2].slice(2)) ? trimmed : undefined;
  }
  return trimmed;
}

// A second tap while the sheet is still coming up would reject ("already presenting")
// and show the failure alert for a link that did open.
let browserOpen = false;

/**
 * Web links open in a browser sheet over the app (SFSafariViewController / Custom Tabs), so
 * autofill, passkeys and Apple Pay work and dismissing it returns to the same screen.
 * Other schemes (tel:, mailto:, app links) go to the system.
 */
export function openPaymentLink(link: string) {
  const url = normalizeLink(link) ?? link;
  if (!/^https?:\/\//i.test(url)) {
    Linking.openURL(url).catch(() => Alert.alert(t("links.openFailed"), link));
    return;
  }
  openWebPage(url, link);
}

/** A web page in a browser sheet over the app; an alert showing `shown` when it cannot open. */
export function openWebPage(url: string, shown = url) {
  const fail = () => Alert.alert(t("links.openFailed"), shown);
  if (browserOpen) return;
  browserOpen = true;
  WebBrowser.openBrowserAsync(url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  })
    .catch(fail)
    .finally(() => {
      browserOpen = false;
    });
}

/** Opens the first link the system can open, in order; an alert when none can. */
async function openFirst(links: string[]) {
  for (const link of links) {
    try {
      await Linking.openURL(link);
      return;
    } catch {
      // try the next one
    }
  }
  Alert.alert(t("links.openFailed"), links[links.length - 1]);
}

/** Another app's store page: the App Store or Play app, falling back to the web page. */
export function openStorePage(app: { appStoreId?: string; playPackage: string }) {
  if (Platform.OS === "ios") {
    if (!app.appStoreId) return;
    openFirst([`itms-apps://apps.apple.com/app/id${app.appStoreId}`, `https://apps.apple.com/app/id${app.appStoreId}`]);
  } else {
    openFirst([
      `market://details?id=${app.playPackage}`,
      `https://play.google.com/store/apps/details?id=${app.playPackage}`,
    ]);
  }
}

/** This app's review form on the App Store, or its Play listing (Play has no link to the review form). */
export function openReviewPage() {
  const url = StoreReview.storeUrl();
  if (!url) return;
  if (Platform.OS === "ios") {
    const review = `${url}${url.includes("?") ? "&" : "?"}action=write-review`;
    openFirst([review.replace(/^https:/, "itms-apps:"), review]);
  } else {
    const id = /[?&]id=([^&]+)/.exec(url)?.[1];
    openFirst(id ? [`market://details?id=${id}`, url] : [url]);
  }
}

/** The app's version and build as the stores know them ("" in a test). */
export const APP_VERSION = Application.nativeApplicationVersion ?? "";
export const APP_BUILD = Application.nativeBuildVersion ?? "";

/** Settings › Contact support: a mail with the version, build and OS; an alert with the address when no mail app can send it. */
export function openSupportMail() {
  const os = `${Platform.OS === "ios" ? "iOS" : "Android"} ${Platform.Version}`;
  Linking.openURL(supportMailUrl(t("settings.supportSubject"), APP_VERSION, APP_BUILD, os)).catch(() =>
    Alert.alert(t("links.openFailed"), SUPPORT_EMAIL)
  );
}

/** Settings › Share: the share sheet with this app's store link. */
export function shareApp() {
  const url = StoreReview.storeUrl();
  if (!url) return;
  Share.share(Platform.OS === "ios" ? { url } : { message: url }).catch(() => {});
}

/** The system's notification settings for this app (Android), or its page in Settings (iOS, which lists Notifications). */
export function openNotificationSettings() {
  if (Platform.OS === "android" && Application.applicationId) {
    Linking.sendIntent("android.settings.APP_NOTIFICATION_SETTINGS", [
      { key: "android.provider.extra.APP_PACKAGE", value: Application.applicationId },
    ]).catch(() => Linking.openSettings());
    return;
  }
  Linking.openSettings().catch(() => {});
}
