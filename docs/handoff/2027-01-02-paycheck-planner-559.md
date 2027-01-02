# Paycheck Planner #559

- Pinned App Kit v0.12.8 for #559 and #568. App Kit's AskProvider now renders the shared BottomSheet.
- Both amount routes use App Kit's BottomSheet. Save and reset call its close ref and the route exits in onClosed. Writes still run after the close.
- The amount editor uses the app's modal palette and button styles, App Kit's handle and keyboard lift, and a fixed footer with Cancel. The remaining native feature request and move-bill sheets still need the keyboard and column helpers.
- Typecheck, lint and all 314 unit tests passed. Device verification is pending; follow the capture script for the sheet, ask and tour checks.
