# 324: Android gate, settings flow failed at "Auto-mark paid on link tap" below Settings

**Cause: stale flow, not an app regression.** The shared step `.maestro/steps/settings-row.yaml` (#311)
guards each row tap with `below: {id: "Settings|Ajustes|Einstellungen"}`. On iOS the modal header's
resource id is its title; on Android the header title is a plain TextView with no resource id
(hierarchy: `'Settings'` at [42,162][257,241], `resource-id=""`), so the guard could never pass there.
The row itself was on screen (y 1430–1487) under the header.

**What changed** (Maestro only, no app code): the guard in `settings-row.yaml` is split by platform.
iOS keeps the same `id:` selector unchanged; Android matches the header title by `text:`.

**Verified** on the `runner` AVD (API 36, x86_64), Release APK of this branch (`assembleRelease`,
no Metro):
- Before the change: settings.yaml failed with the gate's exact assertion.
- After: settings.yaml passed twice in a row (exit 0); the log shows the iOS block SKIPPED and the
  Android block's assert COMPLETED for Currency, Language, Idioma and Sprache.
- adb screenshots: Settings shows "Auto-mark paid on link tap" under Behavior, below the header;
  tapping its switch turns it green (on), tapping again turns it off.
- `tsc --noEmit` and `expo lint` clean.

**Not verified here:** iOS run of settings.yaml (Linux machine). The iOS branch of the step is
byte-identical to before, so iOS behaviour cannot change.

**Lesson:** a modal header's resource id is the title on iOS only. On Android, select the header by
text (`below: {text: ...}`). A shared step written against iOS ids needs an Android run before merge.
