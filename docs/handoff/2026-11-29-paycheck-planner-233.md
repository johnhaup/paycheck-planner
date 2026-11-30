# #233 Request a feature from Settings

## What changed
- Settings ends with a "Feedback" section and a "Request a feature" row, for free and Pro alike.
- `app/feature-request.tsx`: fit-to-contents form sheet (`sheetOptions`), same body cap as
  `AmountSheet` (max height = window − keyboard − top inset) so Send stays above the keyboard.
  Multi-line `AppInput`, `maxLength` 1000, count "850/1000" from 800 characters, Send off until
  3 trimmed characters, spinner while sending. 202 → success haptic, "Thanks!" toast, sheet closes.
  400 / 429 / anything else (network, timeout 15 s, 5xx) → inline message under the field
  (`AppInput error`), text kept. The scroll view keeps its end in view (`scrollToEnd` on layout and
  content size), so at the largest text sizes the field, message and count show, not the title.
- `src/utils/featureRequest.ts`: pure client (body, status → result, never throws), tested in
  `featureRequest.test.ts`. `src/services/featureRequest.ts`: `FEATURE_REQUESTS_URL`, the one
  constant (`__DEV__`: localhost:8787 on iOS, 10.0.2.2:8787 on Android), plus platform, app version
  (`expoConfig.version`) and in-app locale tag.
- 10 strings (`settings.feedback`, `featureRequest.*`) in all 45 locales.
- `.maestro/qa/settings.yaml`: opens the sheet, checks Send is disabled, closes it (swipe on iOS,
  back on Android). Nothing taps Send.

## Verified (Runner 1, iOS 27, dev build on Metro 8082)
- Against `bunx wrangler dev` of paperweight `services/app-requests` (no GITHUB_TOKEN, so the 202
  filed nothing: the Worker logged a 401 from GitHub): link only → 400 message; "Test" → 202,
  toast, sheet closed; after 9 curl requests → 429 message; wrangler stopped → network message.
  Each kept the text. Dark, Light, Accessibility XXXL, Arabic (mirrored, message RTL).
- `bun test`, `bunx tsc --noEmit`, `bun run lint` clean.

## Not verified
- Android (Mac only): emulator URL 10.0.2.2, back closes the sheet, keyboard over Send.
- The live Worker: first deploy is John's (paperweight#71); until then Release shows the network message.

## Pitfalls
- Maestro `inputText` toggles the software keyboard; a `tapOn: "Send"` right after can land
  mid-shift and do nothing. Tap keyboard keys, or wait for animation first.
