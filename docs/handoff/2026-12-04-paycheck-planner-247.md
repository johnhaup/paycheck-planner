# 247: Expenses add button covered the section total

**Cause:** `AppSectionHeader` puts the total at the far right (`space-between`), the same column as the
floating add button. Whenever a header scrolled into the bottom-right corner the button sat on its total.
Bottom padding alone cannot fix that, it only clears the last row (already there).

**Change:** `AppSectionHeader` gets an `inline` prop: the total follows the title, left-aligned
(`justifyContent: flex-start`). Only the Expenses list passes it; other screens keep the right-aligned total.

**Verified (Runner 1, dark, iPhone 17 Pro, catalog seed):** top, middle, bottom of the list. At top the
button overlaps the MESA HEALTH row card but not its "$1,849.39/mo", which is now beside the title.
At the bottom the last row clears the button. tsc and lint pass.

**Pitfall:** `takeScreenshot` in Maestro only accepts a path inside its output dir; use a bare name with
`--test-output-dir`. An erased simulator needs `.maestro/catalog-seed.yaml` before the Expenses list has data.
