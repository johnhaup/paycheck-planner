# paycheck-planner-381: Paywall app icon, entrance motion, even caption lines

## What changed
- `@johnhaup/app-kit` v0.3.4 → v0.4.0 (`package.json`, `bun.lock`), for `@johnhaup/app-kit/paywall`.
- `app/paywall.tsx`, following Big Ups' `screens/PaywallScreen.tsx` (big-ups#58):
  - `PaywallIcon` at the top with `assets/icon.png` (1024 px, drawn at the default 96 pt) and `colors.primary` as
    the glow. The app has no icon picker. Title (`center`) and tagline centred under it.
  - Feature rows enter one after another: `FadeInDown` springified with `SPRING.snap`, delay
    `DURATION.move + i * DURATION.press`. Default `ReduceMotion.System`, so under Reduce Motion the rows are simply
    there and only the icon fades in (PaywallIcon's fade is `ReduceMotion.Never`).
  - The outer `LayoutAnimationConfig` no longer skips entering (it would have skipped the rows); the heading and the
    footer each have their own `LayoutAnimationConfig skipEntering`, so they are there at open and still cross-fade
    on unlock / state changes as before.
  - Tagline and the caption under Buy go through a local `BalancedText` (`useBalancedText`). The footnote lost its
    `paddingHorizontal`: the hook's `maxWidth` includes padding, so the estimate cost a line and it fell back to
    full width. Content `paddingTop` is 64 pt so the glow (62 pt past the icon) fades out before the opaque header.
- Copy, prices, purchase logic and the footer are unchanged.

## Pitfall: useBalancedText keys on the window width only
On the unfolded Duo the footer column settles after the first layout, so the hook kept the first layout's line
count, then fell back to full width and the caption ended on a lone "purchases.". Fix here: `BalancedText` is
keyed by the footer's measured width, so it measures again when the sheet's layout changes. Worth fixing in
app-kit itself (measure on the text's own width); app-kit is not a runner repo, so not filed.

## Verified (Runner 1, iPhone 17 Pro iOS 27.0, dev build on Metro; job-only iPhone Duo iOS 27.1, deleted)
- en, de, ja, ar in dark; en, ar, ja in light; de XXXL; en AX XXXL; unlocked state; Duo on its side, upright and
  folded. Recording at 10 fps: icon pops, rows arrive over ~0.7 s; with Reduce Motion rows are there at once and
  the icon only fades. `.maestro/qa/pro.yaml` passes. `tsc`, `expo lint` clean.
- Japanese caption stays three near-full lines (last ~¾ wide, no orphan): the hook's CJK estimate does not narrow it.
- Screenshots: branch `qa-screenshots`, folder `2026-12-15-381/`.
- Not checked: Android (no emulator on this Mac).
- Metro was started at the same moment as `bun install` and never saw app-kit's new `./paywall` export ("could not
  be found"): restart Metro after changing a git dependency.
