# 500: toggles carry a name, the switch role and their state

## What changed
- `AppToggle` takes a required `accessibilityLabel` and sets `accessibilityRole="switch"` and
  `accessibilityState` (`checked` from `value`, `disabled`). Before, the `Pressable` had none of the
  three, so TalkBack read "Unlabelled".
- `SettingsToggleRow` passes its `label` on (both layouts); `app/income-form.tsx` passes
  `income.form.adjustToWorkday`. No new strings.
- The visible row text stays an accessibility element of its own, so Maestro's text selectors
  (`"Hide cents"`, `ABOVE:` in `steps/settings-row.yaml`, `rightOf: "iCloud sync"`) keep their anchor.
  A screen reader therefore reads the label text and then the switch with the same name.

## Verified (Runner 1, iOS 27.0, dev build on Metro)
- typecheck, lint, 219 tests pass.
- `axe describe-ui` on Settings: every switch (Payday reminder, Unpaid bill reminder, Auto-mark paid,
  Hide cents, iCloud sync, Show What's New) has its row's label, role `switch`, value 0/1; iCloud
  sync signed out is `enabled: false`. Income form (Semi-monthly): "Adjust to workday", switch, 0.
- VoiceOver on (`axe settings set --voiceover on`): one tap puts the cursor on the Hide cents
  switch, `axe tap --count 2` turns it on and the value goes 0 → 1; same for Adjust to workday.
  ![](500/vo-focus-hidecents.jpg) ![](500/vo-hidecents-on.jpg) ![](500/income-vo.jpg)
- Focus return (#482, #493): Pro on the mock store, notifications denied, VoiceOver on: double tap
  Payday reminder → "Notifications are off" → double tap OK → cursor back on the Payday reminder
  switch. ![](500/vo-after-ok.jpg)
- `.maestro/qa/settings.yaml` passes unchanged. Looks unchanged in dark and light
  ![](500/settings-light.jpg).
- Not verified: the spoken words themselves (the simulator shows the cursor and the attributes, not
  speech), and Android TalkBack (recorded with `runner result`, runs on Linux after merge).

## Follow-ups
- `.maestro/catalog-seed.yaml` line 94 still says the switch "has no label of its own". The tap by
  `payday-reminder-switch` stays right; only the comment is stale (engineers do not edit flows).
- No unit test: the change is three props on a `Pressable`; the required prop is checked by tsc.

## Pitfalls
- Maestro's `launchApp` grants every permission by default: a "Don't Allow" tap on the notification
  prompt still left reminders on. Use `permissions: { notifications: deny }` to reach the notice.
