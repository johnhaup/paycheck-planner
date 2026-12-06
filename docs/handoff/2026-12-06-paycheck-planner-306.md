# 306: settings.yaml taps rows under the header

**What changed** (`.maestro/qa/settings.yaml` only, no app code): since #302 Currency sits above Appearance/Language and Settings is longer, so the flow's scrolls left rows half under the modal header and taps landed on it.
- Removed the two scroll-up-to-Language blocks (iOS and Android) and their stale "top row of Region" comment.
- Scroll `Currency, .*` UP with `centerElement: true` before tapping it; scroll `Language, .*` into view again before its tap (centering Currency pushes Language off screen).
- `waitForAnimationToEnd` after each centered scroll before the tap (Idioma, Sprache, the iCloud delete row).

**Verified:** settings.yaml 3 runs in a row on Runner 1 (dev build, Metro 8082) with no failed step. Full `.maestro/qa/` run: see PR.

**Lesson:** `scrollUntilVisible` stops once the row is visible, even under the header, and the tap can fire mid-scroll. Always `centerElement: true` plus `waitForAnimationToEnd`, and re-scroll before each tap rather than assuming an earlier scroll left the row in place.
