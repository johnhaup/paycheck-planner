# paycheck-planner-389: Appearance change cross-fades the window (iOS)

**What changed.** A theme change was one React re-render, so every view swapped palettes in one frame.
- New local module `modules/theme-transition` (iOS, like `layout-direction`): `freeze()` puts a
  `snapshotView(afterScreenUpdates: false)` of the key window on top of it (sheet, dimmed screen behind
  and native chrome included, touches pass through); `fade(ms)` dissolves it with `UIView.animate`
  (not affected by Reduce Motion, so the fade still plays there). A snapshot JS never fades is
  dissolved after 1 s anyway.
- `src/utils/themeTransition.ts` `crossFadeTheme(apply)`: await `freeze`, apply the change, fade
  `DURATION.fade` (180 ms) two frames later, once the re-themed views are on screen. Without the
  module (Android) it just applies.
- `themeStore.setThemeMode` goes through it, and so does Erase all data (and its Undo) when the
  theme mode actually changes; otherwise Erase sets the defaults directly so its own animations show.

**Verified** on Runner 1 (iPhone, iOS 27), dev build rebuilt for the new module, recordings at 60 fps
with mean brightness per frame: Dark→Light, Light→Dark, Dark→System (sim in Light), Erase from Light,
and its Undo each ramp over ~10 frames (about 180 ms) with no single-frame step; Reduce Motion on, the
same. Frame grids: the whole window (sheet, cards, text, dimmed Paychecks behind) dissolves evenly; the
pill still springs, with the snapshot's old pill fading out at the old segment. The Undo toast is in
sonner's own overlay window, outside the snapshot, and appears already in the new palette.
`.maestro/qa/settings.yaml` and `smoke.yaml` pass on the dev build. tsc and lint clean.

**Follow-ups.** Android has no fade yet (filed as paycheck-planner-391): a Kotlin half of the module
would draw the decor view to a bitmap, overlay it and fade it the same way.

**Pitfall.** Toggling Reduce Motion with `simctl spawn defaults write com.apple.Accessibility` sends a
running dev build back to the dev launcher; set it before launching. The snapshot must be taken before
the theme is set (hence the awaited `freeze`); a store subscriber would race React's commit.
