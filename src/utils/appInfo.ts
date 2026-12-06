/**
 * `listing.privacyUrl` and the review contact email in `ship.config.json`, copied rather than imported:
 * that file holds review contact details that must not ship in the bundle.
 */
export const PRIVACY_URL = "https://paycheckplanner.johnhaup.com/privacy";
export const SUPPORT_EMAIL = "haupenbusiness@gmail.com";

/** Apple's standard licence agreement, the app's terms of use on iOS (`brain/principles.md`). */
export const TERMS_URL = "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";

/** "Paycheck Planner 1.2.0 (31)": what the version line copies and what a support email carries. */
export const versionName = (version: string, build: string) => `Paycheck Planner ${version} (${build})`;

/** A support email with room to write at the top and the app's version, build and OS under it. */
export function supportMailUrl(subject: string, version: string, build: string, os: string) {
  const body = `\n\n\n${versionName(version, build)}\n${os}`;
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
