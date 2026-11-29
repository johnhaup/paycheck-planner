# paycheck-planner-220: Manrope on Android (2026-11-28)

## What changed and why
- `AppText` `StruckText` (Android only): the drawn strike-through sat across the middle of the line box. With Roboto
  that was close enough; Manrope's tall line box (ascent 1.066 em, descent 0.3 em) put it ~0.1 em too high, near the
  top of the lowercase letters. It now sits at Manrope's own strike-out position (OS/2 648/2000 = 0.6 x-heights above
  the baseline, where iOS draws it), from `onTextLayout`'s `ascender` and `xHeight`. Thickness is a tenth of the
  x-height (about the old fontSize/18): Manrope's declared 50/2000 em is under a pixel at body size. Before the first
  layout the line stays centred as before.
- Nothing else needed changing: #219's font resource family already gives Android the real faces.

## Verified (Release APK, `runner` AVD API 35, 1080x2400 @420dpi; `fold` AVD for the fold)
- Every text in Manrope: Paychecks, Pay date, Expenses (+ segmented control), Income, income form (inputs too),
  paywall, Settings, Language list, toasts with action ("Marked all paid / Undo"), toolbar titles, tab labels.
- Real weights, measured against the font files: "Mesa Health" (rowTitle 600) inks 243 px; Manrope 600 predicts
  243.6, 400 predicts 236. Hero "$387" (700): top bar of the 7 is 13 px, Bold predicts 12, Regular 7.5.
- Tabular figures: $220.00/$389.00/$250.00 same width on Expenses; $112.85 over $1,650.00 on Paychecks.
- Strike: ink profile puts the line 12 px above the baseline at 15sp (0.31 em; target 0.324), was 16.5 px.
- ar (cold launch), hi and ja at 1.3: letters fall back to the system font, digits/US$/Latin in Manrope, nothing clipped.
- Font scale 1.3 and 2.0 on Paychecks, Pay date, Expenses, income form, paywall: nothing clipped.
- Fold: Electric struck, fold → fitted amounts full size on the outer screen; unfold → full size again.
- `bunx tsc --noEmit`, `bun run lint`. Screenshots: branch `qa-screenshots`, folder `2026-11-28-220/`.

## Follow-ups / pitfalls
- Android draws every `adjustsFontSizeToFit` text smaller than it measures whenever size × density is not a whole
  pixel (font scale 1.3, 2.0): `ReactTextView.onDraw` → `TextLayoutManager.adjustSpannableFontToFit` re-fits with
  integer span sizes truncated on each step of its binary search. Words in `AppWordWrapText` draw at ~84 % at 2.0
  (so a struck word's line runs a few px past it and sits a little low), and the card's pay amount ends ~17 px short of
  the "left" line at 1.3. Pre-existing (#206 saw it with Roboto); RN is prebuilt, filed as its own ticket.
- After an in-session switch to Arabic the November section header can show only its first word; a cold launch
  shows both (same Fabric reload quirk as #206).
- `emulator -avd` needs `-no-window` on this machine (no Qt xcb). The fold AVD has two displays: pass
  `screencap -d <id>` (`dumpsys SurfaceFlinger --display-id`), else the PNG is a warning text.
- iOS not touched (StruckText is Android only).
