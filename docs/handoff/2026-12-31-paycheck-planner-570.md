# #570 Android gate summary assertions

Both gate attempts on 75d1e6f show the collapsed January pills and the Jan 1
Brightline card at the failing steps. Settings shows German-formatted card
amounts (1.980,00 $); Paychecks shows English ($1,980.00).

Stale flow setup in both cases. The summary copy goes back to 0d184a1
(English) and 8004f7b (German). The summary collapses by design. The opening target from
7fa1e60 is the next paycheck when it belongs to the second month. On Dec 31
the sample budget's next check is Jan 1, so asserting the summary immediately
after skipping the tour or closing Settings depends on the date.

Both flows reveal the expanded summary before asserting its original text.
Paychecks also reveals it again before comparing totals after renaming income.
Check tab return before scrolling, since revealing December can move away
from January's home paycheck. Both flows use `appId: ${APP_ID}`.

Verification uses the runner Release APK. The patch only changes flow YAML.
Typecheck, lint and all 314 unit tests passed.

Fresh runner AVD at 1.0 font scale, animations off, soft keyboard enabled.
Read both ADB captures. The English summary showed $4,300.00 in · $1,849.39
assigned. The German summary showed 4.300,00 $ Einkommen · 1.849,39 $
zugewiesen. iOS was outside the Android runner check.

Full Maestro flows passed: paychecks (2m 36s), settings (3m 7s).
