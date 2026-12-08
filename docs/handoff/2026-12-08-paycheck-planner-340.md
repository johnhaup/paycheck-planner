# #340 Pay date detail: title truncated next to Mark all paid (fr, es, th)

**Cause:** on iOS "Mark all paid" is a native bar button item (`unstable_headerRightItems`, HAU-868), so its
width follows the label and the code cannot cap it. fr "Tout marquer comme payé", es "Marcar todo como
pagado" and th "ทำเครื่องหมายว่าจ่ายแล้วทั้งหมด" left the title "Date de…" / "Fecha de…" / a bare Thai back chevron.

**Change:** `payDate.markAllPaid` shortened in three locales only: fr "Tout marquer payé", es "Marcar todo pagado",
th "จ่ายแล้วทั้งหมด". No layout code touched; ja, hi, zh-Hant, ar and en strings are unchanged, so they lay out as before.

**Verified:** Runner 1 (iPhone 17 Pro, iOS 27, sample data, launch args -AppleLanguages): fr "Date de paie",
es "Fecha de cobro", th "วันจ่ายเงิน" all read in full next to the pill, and the Thai back button keeps "กลับ".
tsc and lint clean. The pill's font is fixed (`labelStyle`), so Dynamic Type does not widen it; RTL is untouched.

**Not done:** re-capturing the fr-FR, es-ES and th `02-detail` shots and paychecks previews, left for the #339
upload run (`bun store:screenshots:locales`). Not re-checked at XXXL or ar-SA.

**Pitfall:** a new locale with a long label will truncate the title again; keep the label short (~18 chars).
Never `simctl uninstall` the dev build on the pool simulator: `runner devapp` is needed to get it back.
