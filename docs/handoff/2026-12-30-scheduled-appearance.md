# Scheduled appearance and spotlight tours

Settings → Appearance → Scheduled has two local start times, initially 7 AM and 7 PM.
The schedule stays on this device. Existing choices and the Dark default are unchanged.
One foreground clock checks the local minute and checks again on resume. The resolved
theme drives both native chrome and the app palette. Keep the two time fields inside
the existing theme crossfade. An extra exit animation left light fields over dark rows.

Both tours use the same spring, text reveal after movement, green outline and selection
haptic. The Appearance step explains Scheduled. There are no extra onboarding pages.

App Store shot 08 and the end of the Paychecks preview show the two times. The seven
existing preview videos retain their original footage and add localized simulator
captures. The capture flows share ship/schedule.yaml. The store budget puts Brightline
on capture day so the recording can start even if next Friday is next month.

- Typecheck, lint, all 291 tests, translations for 45 languages and captions for 50 listings.
- iOS 27 dev client on an iPhone 17 Pro simulator. Maestro smoke and settings passed.
  Checked equal-time rejection, changed the evening time, relaunched and checked the
  stacked fields at accessibility size. Seeded consecutive minutes in the test database.
  Light changed to dark in the foreground and returned to light on resume.
- Inspected both iPhone screenshot sizes and preview endings. All seven MP4s decode,
  886 × 1920 at 30 fps with stereo AAC, 27–29 seconds. No upload or submission.
- Android device check remains for the Linux worker during its operating window.
