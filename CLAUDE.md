# Paycheck Planner — Claude Guidelines

Budgets one paycheck at a time: income sources and bills, every upcoming paycheck shows which bills it covers and what is left. Everything is on device; no accounts, no server.

@AGENTS.md

## Commands

```bash
bun install
bunx expo start                  # dev server (Metro)
bunx expo run:ios --device <UDID> --no-bundler   # dev build on a simulator
bun run typecheck                # type check (tsc --noEmit)
bun run lint                     # expo lint
maestro --udid <QA sim UDID> test .maestro/qa/   # regression suite, also the release gate
bun run ship:ios                 # local EAS build + TestFlight upload (expo-local-ship); the runner does this, not you
```

Unit tests: `bun run test` (bun test). The runner runs `typecheck`, `lint` and `test` before every merge and store upload; run all three before calling anything done.

## Layout

- `app/`: Expo Router screens only (`(tabs)` for Paychecks / Income / Expenses; modals and sheets as sibling routes, `paywall.tsx` for Pro).
- `src/`: everything else, imported through `@/` (`@/components/AppText`, never relative paths).
- `src/store.ts`: the one data store (zustand, loaded from and written through to expo-sqlite by `src/db/`, one table per entity, settings in a `settings` table): income sources, expenses, assignments, per-paycheck overrides. Smaller stores live in `src/stores/`.
- `src/utils/`: pure logic (pay dates, money, months, backup, CSV). Keep it free of React.
- `src/services/pro.ts`: the Pro entitlement (see below).

## UI conventions

- Text: always `AppText` with a `variant` (`hero`, `title`, `rowTitle`, `body`, `bodyStrong`, `meta`, `caption`, `section`), never RN `Text` with ad hoc styles.
- Colours: `useColors()` returns the light or dark palette from `@/constants/palette`; never hardcode hex. A fresh install is Dark.
- Spacing and radii: `MEASUREMENTS` from `@/constants/measurements`.
- Reuse the `App*` building blocks in `src/components/` (`AppButton`, `AppCard`, `AppFab`, `AppInput`, `AppSegmentedControl`, `AppSwipeActions`, …) before writing a new one.
- Dynamic Type: rows with a label and an amount stack at accessibility sizes with `useAccessibilityTextSize()`. Cap text (`maxFontSizeMultiplier`) only inside fixed-size boxes.
- Animations and gestures: `react-native-reanimated` and `react-native-gesture-handler` only, never React Native `Animated` or `PanResponder` (lint blocks both). Motion state lives on the UI thread.
- Haptics through `@/utils/haptics`; toasts through `sonner-native`.
- No `Alert.alert` or action sheet (lint blocks both): ask with the app's own sheet, `ask`, `tell` (OK only) or `confirmDestructive` from `@/services/ask` (app-kit's `ask`, drawn by `AppAskProvider`). A native modal that asks needs its own `AppAskProvider` (Settings has one). Maestro taps the choices by label or `askChoice-<role>`. Permission prompts, pickers, the purchase sheet, share and sign-in stay the system's.
- Screens with a large title must keep it collapsing: the scroll view is the screen's root, with `contentInsetAdjustmentBehavior="automatic"`. On Paychecks the month chart collapses into pinned month pills as the title collapses. Both regressed once on an SDK upgrade; QA checks them every run.

## Localization

- i18n-js with make-plural. `t(key)` from `@/localization/i18n`; keys are typed against `en.json`.
- 45 in-app locales in `src/localization/locales/`, RTL for ar, he, ur. Every new string goes into every locale file in the same change.
- Store listing text (49 locales) lives in `ship/listing/`; release notes per version in `ship/release-notes/<version>.json`.

## Pro (one-time unlock, no subscriptions)

- Product `com.johnhaup.paycheckplanner.pro`, $2.99, non-consumable, Family Sharing on. Through `expo-iap` only: no RevenueCat, no analytics, no server.
- `useIsPro()` and the cached entitlement in `src/services/pro.ts`; the store is re-asked on every launch so refunds revoke.
- Gate a control with `useProGate()` (`src/hooks/useProGate.ts`) and show `ProBadge`. Free users see the badge and get the paywall on tap. Nothing a user already has is ever hidden.
- Free: one income source, unlimited bills, this month and next, mark paid, payment links, backup. Pro: more income sources, 12-month view, reminders, set-asides and goals, per-paycheck overrides, history, CSV export. Linear issues labelled `Paid` are Pro features.
- Copy says "one-time purchase", never "lifetime".

## Shipping and QA

Shipping is automated by `~/Projects/linear-runner` (Linear → engineer → QA → merge → release gate → TestFlight). The release gate runs every flow in `.maestro/qa/` on a plain Release build launched with `simctl`, so a flow there must pass with no Metro, no Xcode and no StoreKit test environment. Purchases in the gate run on the mock store (`src/services/proStoreMock.ts`), switched on by the launch argument `-proStoreMock` (`-proStoreMockRevoke` empties its account, the refund path); without the argument the app uses `expo-iap` unchanged. The StoreKit configuration file is only for manual Xcode sessions. Debug builds carry `expo-dev-client` (HAU-571): agents run the runner's shared dev build on Metro and pass `-e METRO_URL=http://127.0.0.1:<port>` to Maestro; every `launchApp` in `.maestro/qa/` carries `--initialUrl` and the three `-EXDevMenu*` arguments, which a Release build ignores. The launcher and dev menu pods are Debug-only, so Release and store builds contain neither. Never open the Xcode app; build with `xcodebuild` or `expo run:ios`.

Shared agent context (principles, decisions, features, QA notes) is in `~/Projects/brain/apps/paycheck-planner/`.

## Agent context document

@docs/AGENT_CONTEXT.md

`docs/AGENT_CONTEXT.md` holds the current state of this repo and its open follow-ups. It is loaded
into every request (imported above), so it is capped at 160 lines.

Recent work lives in `docs/handoff/`, one note per ticket, not loaded. Before starting, read the
newest few (`ls docs/handoff | tail -5`), then search the notes and the lessons file for every
screen, component, build step or tool you are about to touch:
`grep -rn -i "<name>" docs/handoff docs/AGENT_LESSONS.md`.

Before ending any turn that changed code, write or update your own note,
`docs/handoff/<YYYY-MM-DD>-<ticket or branch slug>.md`. One note per ticket; a branch that already
has one keeps updating it. Keep it under 40 lines: what changed and why, how it was verified,
follow-ups, and any lesson or pitfall. A Stop hook (`.claude/hooks/check-agent-context.sh`) blocks
the turn until a note is touched. Commit the note with the code it describes.

From a branch, never add entries to `docs/AGENT_CONTEXT.md`, `docs/AGENT_LESSONS.md` or
`docs/AGENT_CONTEXT_ARCHIVE.md`: every open pull request would add at the same place and they
would all conflict. Change `docs/AGENT_CONTEXT.md` only to fix or delete a line that is no longer
true. Notes are folded into those files on `main`, by one job at a time.
