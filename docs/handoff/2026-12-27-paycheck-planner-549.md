# #549 iOS store archive cache failure

The full 78-line ship log in `~/runner/builds/paycheck-planner/2026-12-27-032554`
on mbp-512 shows Fastlane/Xcode stopping on three missing LLVM CAS include-tree
objects. The job directory retained the ship transcript and no separate raw
Xcode archive log. The preceding successful upload on Dec 26 (build 161,
`f462298`) passed the same stage with the same Expo Doctor warning.

Set `GYM_XCARGS` on the iOS section of `production-local` to pass
`COMPILATION_CACHE_ENABLE_CACHING=NO` to the archive command for the app and
Pods. This avoids the shared compilation cache for this archive. Existing
local signing assets were readable through worktree links. Signing settings
and assets were unchanged.

Expo Doctor 1.21.9 reported 19/20 checks passing. The one failed check is SDK
58 dependency version alignment (including Expo 58.0.22 versus 58.1.5).
EAS continued to CocoaPods, Metro and Fastlane. The SDK update is outside
this archive fix.

Smoke on Runner 1 (iOS 27.0) reached all three empty tabs and loaded the
sample budget. The launch capture showed the app icon. Captures show
[empty Income](549/empty-income-dark.png), the [dark Paychecks tour](549/paychecks-tour-dark.png)
over Mesa Health cards, and the [light Paychecks chart and cards](549/paychecks-light.png).
The targeted Light switch passed. Smoke's Brightline assertion failed because
December showed Mesa Health. Follow-up #550 tracks the flow. Simulator released.

On mbp-512 with Xcode 27.1 (27A9275), the unchanged `c6ca960` baseline
exported a signed IPA using `eas build --platform ios --profile production-local
--local --non-interactive` with a fresh work directory. The original CAS
failure did not recur. The original runner's cache state was unavailable.

The first fixed run confirmed the Xcode flag and reached signing. It
overlapped the baseline run, whose EAS cleanup removed the temporary
installed profile before the fixed run signed the app. Retry sequentially
with the existing credentials. Keep the EAS store builds for this app
serial because EAS installs and removes the same provisioning profile.

The sequential fixed run exported a signed IPA (build 165). Xcode logged
the override and archive success. IPA integrity, typecheck, lint and all
288 tests passed. TestFlight submission remains with the release runner.
