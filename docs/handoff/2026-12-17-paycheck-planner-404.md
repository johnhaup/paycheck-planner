# paycheck-planner-404: Pro in-app purchase localized in every store listing locale

**What changed (stores, not the app).** The Pro product `com.johnhaup.paycheckplanner.pro` had only en-US text in
both stores. The translations now live in `ship/iap/pro.json`, one text per in-app language. App Store: name "Pro"
(same in every locale, like the in-app PRO badge) and a description of at most 55 characters. Play: title
"Paycheck Planner Pro" (the in-app paywall title in every locale) and a description of at most 200 characters.
Terms follow `pro.*` in `src/localization/locales`.

- App Store Connect (IAP `6829463801`), 49 localizations added with `POST /v1/inAppPurchaseLocalizations`: ar-SA,
  bn-BD, ca, cs, da, de-DE, el, en-AU, en-CA, en-GB, es-ES, es-MX, fi, fr-CA, fr-FR, gu-IN, he, hi, hr, hu, id, it,
  ja, kn-IN, ko, ml-IN, mr-IN, ms, nl-NL, no, or-IN, pa-IN, pl, pt-BR, pt-PT, ro, ru, sk, sl-SI, sv, ta-IN, te-IN, th,
  tr, uk, ur-PK, vi, zh-Hans, zh-Hant.
- Google Play, 48 listings added with one `PATCH .../onetimeproducts/<id>?updateMask=listings&regionsVersion.version=2026/01`
  (en-US kept): ar, bn-BD, ca, cs-CZ, da-DK, de-DE, el-GR, en-AU, en-CA, en-GB, es-419, es-ES, fi-FI, fr-CA, fr-FR,
  gu, hi-IN, hr, hu-HU, id, it-IT, iw-IL, ja-JP, kn-IN, ko-KR, ml-IN, mr-IN, ms, nl-NL, no-NO, pa, pl-PL, pt-BR,
  pt-PT, ro, ru-RU, sk, sl, sv-SE, ta-IN, te-IN, th, tr-TR, uk, ur, vi, zh-CN, zh-TW. Purchase option `buy` is still ACTIVE.
- Nothing could not be set. Credentials: the ASC team key `~/.appstoreconnect/private_keys/AuthKey_2B672G8285.p8`
  (issuer in `linear-runner/v2/config/runner.example.yaml`) and `credentials/android/service-account-key.json`.

**Verified** by repeating the runner's parity check (`linear-runner/v2/internal/coord/parity.go`) against the live
APIs: App Store has 50 listing locales and the product has a name and description in all 50. Play has 49 listing
languages and the product has a title and description in all 49. Nothing is missing in either store. No app code
changed, so there was nothing to check on the simulator. `bunx tsc --noEmit` and `bun run lint` pass.

**App Review.** The new App Store localizations are `PREPARE_FOR_SUBMISSION` while the product stays `APPROVED`
(App Store Connect also added an en-US draft copy with the same text). `POST /v1/inAppPurchaseSubmissions` returned
201, but right afterwards the localizations still showed that state and no review submission was listed. If they
are still drafts at the next release, add the IAP to that version's submission. The runner submits only
`READY_TO_SUBMIT` products, so it will not pick these up by itself (filed as linear-runner#118).

**Pitfalls.** Play's PATCH path is lowercase `onetimeproducts`; the camelCase `oneTimeProducts` works for GET but
returns an HTML 404 for PATCH. The App Store description limit is 55 characters (mr and tr needed shortening).
