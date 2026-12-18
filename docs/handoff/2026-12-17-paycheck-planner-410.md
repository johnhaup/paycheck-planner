# #410 Paywall tagline: "No ads, no account, no subscription."

- `pro.subtitle` in all 45 locale files now reads "<existing first sentence> <second sentence of johnhaup/apron's `proTagline`>". English: "One-time purchase. No ads, no account, no subscription."
  ja/zh/th/vi/ur had a different first-sentence shape; the old "no subscription" clause was dropped there since the new sentence says it.
- The sentence is true: no ads, no account, no server (CLAUDE.md).
- No layout change; `LIST_MAX_SCALE` stays 2. Longest new unbreakable token is ml "സബ്സ്ക്രിപ്ഷനില്ല." (18 chars, tagline is the smaller `meta` font), narrower than the rows' ml word that sets the 2.17x limit, so 2x still holds. Estimated by token length, not re-measured with CoreText.

## Verified
- tsc, lint clean. Paywall (Settings > Pro row) on iPhone 17 Pro sim at XXXL text, light and dark: tagline wraps to two balanced lines, no clipping, rows/caption/price unchanged.
- Not checked: a 375pt phone (pool only has iPhone 17 Pro) and non-English locales visually.

## Pitfall
- Maestro: the Settings Pro row's text is split ("Paycheck Planner Pro" / "One-time purchase"), and the Settings tour can cover it; tap by point after skipping the tour. `takeScreenshot` files land in `~/.maestro/tests/<run>/<flow>/takeScreenshot/`.
