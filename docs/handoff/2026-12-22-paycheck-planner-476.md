# Android Settings tour rotation

Pinned App Kit v0.6.9 (09a0f4a). Its short-window scroll calculation
works with the existing Settings sync target. No local layout change.

Fresh Release install, API 35 runner at 1080×2400, 420 dpi.
Enabled ignore-orientation-request. Welcome → gear → Notifications →
Appearance → Next, locked rotation 1 during transition, dismissed tutorial.
Recording showed dim rows until settled. Compared with 471/landscape.jpg,
the outline now contains the entire Google Drive sync label and switch.
The secondary sign-in hint extends below the outline. The full tour card fits.
TalkBack 15 touchscreen swipes reached body, Skip and Next. With animation
scales zero, focus returned to the body after rotation. Double-tap on Next
advanced to Data. Rotation 0 framed backup, restore and CSV together.
Verified focus visually without audio. Restored free rotation, ignore false,
animation settings, night mode and accessibility.

Sample Paychecks tour stayed on step 1 through System Light → Dark → Light.
Dark alone outlined the target. Normal Next moved card and cutout together.
Typecheck, lint, 214 app tests and 81 App Kit tour tests passed.
No Android follow-up.

![Landscape, TalkBack traversal and portrait Data](476/rotation.jpg)
