# Paycheck Planner #568

- App Kit v0.12.8 landed with #559 (shared commit 679af2d, merged as 41f2844). Confirmed the manifest, lockfile and upstream tag resolve to 0b68dafa.
- Added first-card visibility assertions to the smoke journey. Typecheck, lint, 314 unit tests and smoke.yaml passed on Runner 1 (iOS 27.0).
- Frame-stepped the dark recording from sample Paychecks and first-open Settings. Both first cards faded at their final size and position. The earlier iOS Reduce Motion recordings showed no travel in either tour.
- Paychecks steps 2–5 and Settings step 3 landed the highlight before fading the card in place. On Settings steps 2 and 4, the list finished scrolling and the incoming highlight and card became visible together at their destination. Settings has four steps.
- Reviewed the empty Paychecks Welcome and both first-card screenshots in light and dark. The cards sit below the monthly balance and Notifications highlights, respectively.
- Android recordings and reduced-motion checks remain in the existing grouped runner record. Maestro checks card visibility and tour progression. Frame review is needed for geometry and timing.
