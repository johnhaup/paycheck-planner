import { requireNativeModule } from "expo";
import { AppState, Linking, Platform, Share } from "react-native";
import * as Application from "expo-application";
import * as StoreReview from "expo-store-review";
import * as WebBrowser from "expo-web-browser";
import { t } from "@/localization/i18n";
import { tell } from "@/services/ask";
import { SUPPORT_EMAIL, supportMailUrl } from "@/utils/appInfo";
import { normalizeLink } from "@/utils/normalizeLink";

// A second tap while the sheet is still coming up would reject ("already presenting")
// and show the failure alert for a link that did open.
let browserOpen = false;
let cancelExternal: (() => void) | undefined;

/**
 * Web links open in a browser sheet over the app (SFSafariViewController / Custom Tabs), so
 * autofill, passkeys and Apple Pay work and dismissing it returns to the same screen.
 * Other schemes (tel:, mailto:, app links) go to the system.
 */
export function openPaymentLink(link: string, onPresented?: () => void) {
  const url = normalizeLink(link) ?? link;
  if (!/^https?:\/\//i.test(url)) {
    cancelExternal?.();
    let departed = false;
    let returned = false;
    let opened = false;
    const stop = () => {
      subscription?.remove();
      if (cancelExternal === stop) cancelExternal = undefined;
    };
    const finish = () => {
      if (cancelExternal !== stop || !opened || !returned) return;
      stop();
      onPresented?.();
    };
    const subscription = onPresented && AppState.addEventListener("change", (state) => {
      if (state === "background") departed = true;
      if (departed && state === "active") returned = true;
      finish();
    });
    cancelExternal = stop;
    Linking.openURL(url).then(() => {
      opened = true;
      finish();
    }, () => {
      stop();
      tell(t("links.openFailed"), link);
    });
    return;
  }
  openWebPage(url, link, onPresented);
}

/** A web page in a browser sheet over the app; a message showing `shown` when it cannot open. */
export function openWebPage(url: string, shown = url, onPresented?: () => void) {
  const fail = () => tell(t("links.openFailed"), shown);
  if (browserOpen) return;
  cancelExternal?.();
  browserOpen = true;
  // On iOS the promise settles at dismissal. Our Expo patch emits at presentation completion.
  const presented = Platform.OS === "ios" && onPresented
    ? requireNativeModule<{ addListener(event: "onBrowserPresented", listener: () => void): { remove(): void } }>("ExpoWebBrowser")
        .addListener("onBrowserPresented", onPresented)
    : undefined;
  WebBrowser.openBrowserAsync(url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  })
    .then(({ type }) => {
      if (Platform.OS === "android" && type === "opened") onPresented?.();
    }, fail)
    .finally(() => {
      presented?.remove();
      browserOpen = false;
    });
}

/** Opens the first link the system can open, in order; a message when none can. */
async function openFirst(links: string[]) {
  for (const link of links) {
    try {
      await Linking.openURL(link);
      return;
    } catch {
      // try the next one
    }
  }
  await tell(t("links.openFailed"), links[links.length - 1]);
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

/** Settings › Contact support: a mail with the version, build and OS; a message with the address when no mail app can send it. */
export function openSupportMail() {
  const os = `${Platform.OS === "ios" ? "iOS" : "Android"} ${Platform.Version}`;
  Linking.openURL(supportMailUrl(t("settings.supportSubject"), APP_VERSION, APP_BUILD, os)).catch(() =>
    tell(t("links.openFailed"), SUPPORT_EMAIL)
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
