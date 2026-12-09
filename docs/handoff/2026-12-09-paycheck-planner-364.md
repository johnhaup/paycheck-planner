# paycheck-planner-364: Android gate failed @ addb7f5 (paychecks "Available", settings "Hide cents")

**Cause: the emulator's text size, not an app regression.** addb7f5 changed only `app/move-bill.tsx`.
The gate's failure screenshots show every body label about 1.3x the size seen in the passing gate
two hours earlier (05:00, same screens): "Hide cents" measures 255 px wide, against 196 px. The shared
`runner` AVD keeps its userdata between boots (`-no-snapshot` does not wipe it), and another job had
left `settings put system font_scale 1.3` on it. At 1.3 "Hide cents" sits under the navigation bar
and "Available" below five bills, so Maestro does not count them as visible. By 08:15 someone had
set the AVD back to 1.0.

Reproduced on the `runner` AVD (API 35, 1080x2400) with the gate's own addb7f5 Release APK:
font_scale 1.0 → both flows pass unchanged; 1.3 → both fail at the gate's exact steps, with a
screenshot pixel-identical to the gate's.

**What changed** (Maestro only, no app code): the steps that assumed default text size now scroll
to their label instead of asserting it on the first screen.
- `paychecks.yaml`: `scrollUntilVisible` DOWN to "Available"; before the Pro pay-amount tap, scroll UP
  to "Change .* pay amount for this paycheck" (it is in the hero, above Available).
- `settings.yaml`: on opening, wait on the Pro row, scroll to "Hide cents", scroll back up to the Pro row.
  After the gear in Spanish and German, scroll to "Ocultar decimales" / "Cent ausblenden" instead of
  waiting for them (`settings-row.yaml` needs that label on screen).
- At the default size every new scroll is a no-op, because the label is already on screen.

**Verified** (Release APK, no Metro): font_scale 1.3: settings and paychecks pass ×2. Font_scale 1.0:
both pass ×2. `tsc --noEmit` and `expo lint` clean. The AVD was left at font_scale 1.0.

**Not verified here:** the iOS runs (Linux machine). The new steps are platform-neutral scrolls that
do nothing when the label is already visible. iOS's Sync block still waits for "Hide cents" directly
(iOS only, default text size).

**Follow-up (linear-runner, not this repo):** `android-gate.sh` should reset the shared AVD after boot
(`settings put system font_scale 1.0`, `cmd uimode night no`, `wm density reset`). Otherwise other apps'
gates can fail the same way when a job changes the accessibility settings and does not restore them.

**Lesson:** a gate failure on Android where text looks bigger than in the last passing run is the AVD's
font_scale. Compare against the previous gate's screenshots in `~/runner/builds-android/<app>/`.
Agents that change `font_scale` on `runner` must set it back to 1.0.
