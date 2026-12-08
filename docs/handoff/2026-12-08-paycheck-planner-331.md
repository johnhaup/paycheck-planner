# 331: marketing site store badges

The change is in `johnhaup/johnhaup-sites`, PR https://github.com/johnhaup/johnhaup-sites/pull/10. This repo only gets this note.

- Google Play badge on paycheckplanner.johnhaup.com (`apps/paycheck-planner/public/playstore.png`, `androidUrl`).
- App Store badge is behind `const appStoreLive = false` in `apps/paycheck-planner/src/routes/home/index.jsx`. **When 1.2.0 is approved and https://apps.apple.com/app/id6825905363 returns 200, set it to `true`.** Until then the note reads "Coming soon to the App Store".
- `story` removed for Paycheck Planner; `packages/ui` `AppLanding` now renders the story section only when `story` is passed. Plate Weight and other apps still pass Lorem ipsum stories (not in scope; same fix there: delete their `story` prop).

Verified: `vite build` and `eslint` pass; no Lorem or old "Coming soon ... Google Play" text in dist; `vite preview` returns 200 for `/`, `/support`, `/privacy` and `/playstore.png`.
Unverified: the live site after deploy, visual look of the badge (no browser screenshot taken), the App Store badge once the flag flips.
