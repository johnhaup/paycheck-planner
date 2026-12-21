# paycheck-planner-435: lint bans React Native Animated; motion audit

## What changed and why
- `eslint.config.js`: `Animated` and `PanResponder` from `react-native` join `Alert`/`ActionSheetIOS` in the one
  `no-restricted-imports` rule (a second rule entry would replace the first). Error, no exemptions.
- `package.json` `lint` is `expo lint .`: plain `expo lint` lints only `app/`, `components/`, `src/`, so a file at the
  root or in a new folder slipped past the ban (tried: `lib/x.ts` and `./x.ts` passed). Whole-repo lint needed
  `__dirname`/`Buffer` as globals for `plugins/**/*.js` and `scripts/**/*.mjs` (their only errors).
- `CLAUDE.md` UI conventions: one line, Reanimated and gesture-handler only, lint enforces it.
- No file imported `Animated` or `PanResponder` (lint over the whole repo is clean).

## Audit (UI-thread rule; files read: every file in app/ and src/ that imports reanimated, gesture-handler,
## or scrolls programmatically, 42 files)
- `useCountUp.ts` 137-145: count is a JS rAF loop doing `setShown` every frame. Rework filed: #438.
- `LaunchAnimation.tsx` 108/140 with `usePaycheckScroll.ts` 475: "first screen drawn" goes UI → `scheduleOnRN` →
  zustand → effect → rAF → `withDelay` fade. One JS round trip at launch, inside the 5 s fallback; no visible effect.
- `(paychecks)/index.tsx` 302-303: tour starts 700 ms after `scrollToRow(LIST_TOP)` (glide max 600 ms). A timer
  sequencing a scroll; once per install, no visible effect seen. Left: a glide-end callback must also handle a glide
  that never starts (`targetY` null), or the tour would never open.
- `AppAnimatedListCell.tsx` 68: 100 ms timer turns layout animations back on after a filter swap. Not motion.
- Clean: `usePaycheckScroll` (scroll, header drag, glides, anchor all worklets), `MonthBarChart`, `PaychecksHeader`
  (month name only on month change), `ShortfallLine`, `AppSwipeActions`, `AppSegmentedControl`, toggles, FAB.
  Prop-driven `useEffect` → `withTiming/withSpring` (toggle, check, bar height) reacts to React data; acceptable.

## Verified
- Probes: `import { Animated } from "react-native"` in `src/` and `lib/`, multi-line `PanResponder` import, all fail
  lint; removed, lint passes. Alert ban still fires. typecheck, `bun run test` (147 pass). Maestro `.maestro/qa/` on Runner 1 (dev build): 5/6, then
  `paychecks` failed once at "Mark Internet unpaid" is visible and passed on two reruns (no runtime code changed here).
- No motion changed, so nothing to step frame by frame.

## Pitfalls
- `expo lint` with no path skips folders outside app/components/src; lint `.` for repo-wide bans.
