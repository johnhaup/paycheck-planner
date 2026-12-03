import { Alert, Linking } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { t } from "@/localization/i18n";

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
  const fail = () => Alert.alert(t("links.openFailed"), link);
  if (!/^https?:\/\//i.test(url)) {
    Linking.openURL(url).catch(fail);
    return;
  }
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
