# Request a feature: no Pro flag, app-requests URL

John's call on 2026-11-30 (johnhaup/paperweight#76): feature requests no longer send whether the
user bought Pro, so Play Data safety needs only "Other user-generated content", not "Purchase
history". The Worker was also renamed from paperweight-requests to app-requests (never deployed
under the old name), so the Release URL is now https://app-requests.johnhaup.workers.dev.

- Request body is now { app, text, platform, locale, appVersion }; the screen no longer reads Pro.
- The Worker ignores a `pro` field if an old build sends one.
- Verified: typecheck and the featureRequest tests pass; lint passes on the changed files.
- Follow-up for John: paycheck-planner#252, the Play Data safety answers for the release that ships this.
- The Worker still needs its first deploy (johnhaup/paperweight#71).
- Later the same day the Worker moved to its own repo, johnhaup/app-requests; the comment pointing
  at its contract now says so.
