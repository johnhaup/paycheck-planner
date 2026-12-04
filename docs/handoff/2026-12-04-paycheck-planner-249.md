# 249: Pay date "Short by" and "Move a bill" were cramped

**Cause:** `PayDateSummary`'s short row was `alignSelf: flex-start` with a shrink-only text, so the two
labels sat side by side. The list card (`PaycheckCard`) gives the text `flex: 1`, which pushes the action to the trailing edge.

**Change:** `PayDateSummary.tsx`: short row stretches full width, the "Short by" text takes `flex: 1` (new `shortText`
style, same as the card). The stacked (accessibility size) layout is untouched: it already stacks the icon, amount and action.

**Verified (Runner 1, dark, iPhone 17 Pro):** set Brightline's Dec 4 pay to $580 -> "Short by $667.00" at the leading edge,
"Move a bill" at the trailing edge, clear gap. Tapping "Move a bill" opens the move sheet ("Short by ... on ...").
tsc and lint pass.

**Not verified:** largest text size (stacked branch unchanged, not re-shot); light mode.
**Pitfall:** `./scripts/catalog.sh --seed` fails on today's date (cannot find a "Mesa Health" paycheck card to scroll to),
so the shortfall for shot 13 had to be made by hand (edit the pay amount). Not fixed here.
