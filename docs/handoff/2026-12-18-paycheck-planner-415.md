# paycheck-planner-415 (+ #391, #401; checks #379, #383, #386, #408), Android, 2026-12-18

## What changed
- `modules/theme-transition` has an Android side (`expo-module.config.json` lists it, `android/build.gradle`,
  `ThemeTransitionModule.kt`):
  - #415 `setAppNightMode(mode)`: `UiModeManager.setApplicationNightMode` on API 31+ (System → AUTO). Called from
    `app/_layout.tsx` next to `Appearance.setColorScheme` through `setAppNightMode` in `src/utils/themeTransition.ts`.
  - #391 `freeze()` draws the decor view (`drawToBitmap`) into a non-clickable, TalkBack-hidden ImageView on top;
    `fade(ms)` animates it out and removes it; auto-fade after 1 s. `crossFadeTheme` needed no change.
- #401 `app/(tabs)/(paychecks)/index.tsx`: Android gear light 32 dp centred on the 22 dp gear button (was 40 dp,
  9 dp off); the tab-bar step is dropped only on iOS two columns, so the unfolded fold keeps 5 steps.

## Verified (runner AVD API 35 + fold AVD, Release APK)
- #415: on main the cold-start bug did NOT reproduce (Dark+phone light and Light+phone dark both gave the right
  alert, also after flipping the phone scheme live). After: same results, Light→Dark in Settings after a cold start
  turns the alert dark, System follows the phone live; the system stores `night_mode` in
  `/data/system_ce/0/package_configs/com.johnhaup.paycheckplanner_config.xml`. The launch splash is always
  `#14171C` (app.json), so it is not a check.
- #391: screenrecord mean grey per frame, Dark→Light 38→42→54→74→99→126→155→184→207→225→240; Light→Dark and Erase
  all data from Light fade over 3–4 frames. A middle frame is an even blend, status bar included.
- `.maestro/qa/` `--exclude-tags ios`: 5/5 passed (11m 48s); smoke + settings re-run after the tour change.
- #379, #383, #386, #408 checks: see each `runner result`; screenshots on branch `qa-screenshots`, `2026-12-18-415/`.
- `bunx tsc --noEmit`, `bun run lint`, `bun test` (132) pass.

## Not verified / follow-ups
- Android 8–11: `setAppNightMode` is a no-op below 12; no image below API 32 on the worker.
- TalkBack: focus lands on the tour card and Skip/Next are labelled buttons, but adb cannot drive TalkBack
  gestures (injected input bypasses it), so moving focus to Skip/Next needs a person.
- app-kit-7: at font 2.0 a tour card is clipped when neither side of a tall cutout fits (Settings step 1).
- Entering split screen at Paychecks step 2 once moved the tour to step 3 (target off-screen in the half window).

## Pitfalls
- uiautomator dump returns nothing while the paywall is open (it never idles); tap by coordinates there.
- At font 2.0 Settings → Appearance stacks Light/Dark/System vertically; "^System$" also matches other text.
- Split screen by adb: start another app, then
  `dumpsys activity service SystemUIService WMShell splitscreen moveToSideStage <taskId> 0` (`exitSplitScreen <id>`).
- zsh: `$sha:refs/...` is read as the `:r` modifier; write `${sha}:refs/...`.
