# Play uploads are released to the internal track, not left as drafts

2026-11-28, no ticket (John's decision, 2026-11-27).

## What changed and why

`submit.production.android.releaseStatus` in `eas.json` went from `draft` to `completed`. Two lines in `docs/AGENT_CONTEXT.md` that said uploads are drafts were corrected.

John asked on 2026-11-27 whether the Linux Play upload publishes to the internal track. It did not:
`eas submit` created a draft release, and testers got a build only after John rolled it out in Play
Console. He chose `completed` for every app, so each upload reaches internal testers by itself.

## Verification

- `eas.json` parses and `completed` is a value EAS accepts (`AndroidReleaseStatus` in `@expo/eas-json`).
- Not verified against Play. Play answers "Only releases with status draft may be created on draft app" for an app that has never had a release rolled out. If the next Android submit fails with that message, put `releaseStatus` back to `draft` for this app until John has rolled one release out by hand.

## Follow-ups

- Watch this app's next Android build in `runner status`: the `android last:` line shows the upload.

## Lesson

- The change was approved and edited in three main checkouts on 2026-11-27 but never committed, so it
  did nothing for a day. An edit in a main checkout is not shipped until it is on `origin/main`.
