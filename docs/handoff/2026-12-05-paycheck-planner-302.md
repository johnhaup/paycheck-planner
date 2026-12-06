# paycheck-planner-302: Settings to the Standard Settings (rows and order)

**Order** (`app/settings.tsx`): Pro; Notifications (+ "Notification settings" row and hint while permission is
denied); Behavior (auto-mark paid, Currency); Appearance (Light/Dark/System, Hide cents, Language); Data (sync rows,
Back up, Restore from backup, Export CSV, Erase); Help & Feedback (Contact support, Request a feature, Rate, Share);
About (Restore purchases, Privacy policy, Terms of use iOS only, More apps under its own sub-header); "Version x (build)".
`SettingsSyncSection` lost its "Sync" header (it is the top of Data). Keys `settings.region`, `settings.feedback`,
`settings.sync.title` removed from every locale.

**New pieces**
- `src/utils/appInfo.ts`: privacy URL, support email (`haupenbusiness@gmail.com`, the review contact in
  `ship.config.json`, copied not imported), EULA URL, `supportMailUrl`. `src/utils/links.ts`: `openWebPage`
  (browser sheet, also used by payment links), `openSupportMail` (alert with the address when no mail app),
  `shareApp` (store URL from app.json via `StoreReview.storeUrl()`), `openNotificationSettings` (iOS app page in
  Settings; Android `APP_NOTIFICATION_SETTINGS` intent), `APP_VERSION`/`APP_BUILD` (expo-application).
- `useNotificationsDenied`: `getPermissionsAsync().status === "denied"`, re-read on foreground and after a prompt.
- `restoreProPurchases()` in `services/pro.ts` (expo-iap module `restorePurchases`, mock store on `-proStoreMock`).
- Erase (`src/utils/erase.ts`): budget tombstoned as before, and theme, reminders, currency and language reset to
  defaults; Undo puts both back (`withUndo` gained `undoMore`). Pro stays. The confirmation now says settings reset and
  the budget is erased from iCloud / Google Drive and other devices when sync is on.
- What's New: `checkWhatsNew` in `initDatabase` compares the device setting `whatsNew.seenVersion` (in
  `DEVICE_SETTINGS`, never synced) with the native version. No record (fresh install, or an install from before this)
  = recorded silently. The root layout pushes `/whats-new` (modal) after `LaunchAnimation` calls `onDone`. Notes come
  from `ship/release-notes/<v>.json` via a static map in `src/services/whatsNew.ts` (`@ship/*` tsconfig alias): **a
  new notes file needs its import line there**. Other platform's "Android:"/"iOS:" lines dropped.
- Native deps added: expo-application, expo-clipboard (`runner devapp` rebuilt the dev client).

**Verified** (Runner 1, iOS 27, dev build): order in dark and light, German; Restore purchases on the mock store
(nothing → toast; after Buy → "Pro restored"); version tap copies "Paycheck Planner 1.2.0 (1)" (pbpaste); Privacy and
EULA open in the browser sheet; Share opens the share sheet with apps.apple.com; Contact support shows the address
alert (simulator has no Mail; the mailto body is unit-tested); with `permissions: notifications: deny` the row shows
and opens the Settings app; What's New after setting seen=1.1.0, en and de, once only; Erase resets Light→Dark, Undo
restores. Maestro `settings.yaml` (updated: scrolls to Language, Data and the XXXL segments, which moved), `smoke`,
`pro` pass. tsc, lint, `bun test` (whatsNew + support mail tests) pass.

**Not verified**: Android (share, notification intent, no Terms row) — no emulator here. A real Mail compose.
**Pitfalls**: Maestro `launchApp` allows every permission unless `permissions: { notifications: deny }`.
`.maestro/catalog/4x-settings-*` screenshot flows may need new scroll positions.
