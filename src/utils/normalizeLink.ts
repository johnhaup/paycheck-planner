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
