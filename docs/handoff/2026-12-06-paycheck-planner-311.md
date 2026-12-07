# 311: settings.yaml taps the iCloud delete row under the header

**What changed** (Maestro only, no app code):
- New shared step `.maestro/steps/settings-row.yaml` (env `ROW`, `ABOVE`): centred `scrollUntilVisible` DOWN to the row, `waitForAnimationToEnd`, then up to 5 slow small swipes (content down) while `ABOVE` is not `below: {id: "Settings|Ajustes|Einstellungen"}`, then asserts both.
- `settings.yaml` uses it before every row tap that used a centred scroll: Currency (`Auto-mark paid on link tap`, after its own scroll UP), Language (`Hide cents`), Idioma (`Ocultar decimales`), Sprache (`Cent ausblenden`), and the iCloud delete row (`iCloud sync`). Added screenshot `settings-sync-delete-row` before the delete tap.

**Why:** since #309 Settings is one row longer and the centred scroll to the delete row stopped with it at y 93–153 under the header bar (y 78–132). Maestro counts it visible, so the tap hit the header. Currency (after the UP scroll) was also at y 121 under the header.

**Verified:** Runner 1, dev build on Metro 8082: settings.yaml 3 runs in a row with exit code 0; the guard swiped once for Currency and once for the iCloud row, and the screenshot shows the red delete label clear of the header. Full `.maestro/qa/` suite 6/6 passed, exit code 0 (11 m 42 s).

**Lessons:**
- Maestro's `below` compares element **tops**, not centres or top vs bottom: a row whose top is 15 pt under the header's top passes `below: {id: header}` while mostly hidden. Guard with an anchor element far enough above the target (here a label 74 pt above, more than the 54 pt header height).
- The modal header's resource id is the screen title (`Settings`, `Ajustes`, `Einstellungen`).
- `scrollUntilVisible.direction` cannot come from an `${env}` variable ("Incorrect Format: direction"); scroll UP in the caller instead.
