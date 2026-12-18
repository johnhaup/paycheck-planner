# paycheck-planner-419: typecheck script

## What changed
- `package.json`: `"typecheck": "tsc --noEmit"`, so the runner (runner-130) runs it before every
  merge and store upload. A missing script is skipped silently, which is why it needed adding.
- `CLAUDE.md`: commands list uses `bun run typecheck`; the line "No unit tests exist" was false
  (16 bun test files, 132 tests) and now says the runner gates on `typecheck`, `lint` and `test`.

## Type errors
None. `tsc --noEmit` on `main` (3eace1c) already exited 0, so no code changed.

## Verified
- `bun run typecheck` and `npm run typecheck`: exit 0.
- `bun run lint`: exit 0. `bun run test`: 132 pass, 0 fail.
- No native change. App relaunched on Runner 1 via `runner devapp` and opened on Metro 8082.

## Pitfall
- `tsconfig.json` excludes `scripts/`, so the store/ship `.mjs` scripts are not type checked.
