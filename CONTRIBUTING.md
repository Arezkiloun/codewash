# Contributing

## Workflow

1. Branch from `main`: `core/<topic>` or `platform/<topic>` (see the ownership table in `docs/PLAN.md`).
2. Keep one intent per pull request and keep it small.
3. Run `npm run check` before pushing. It runs exactly what the CI runs.
4. Open a pull request with the template. The CI must be green before merging. Merge with a merge commit so each small commit stays in the history.

## Rules

- No refactoring without characterization tests that freeze the current behavior first.
- Every refactoring references the debt item it addresses in `docs/DEBT.md` (`C-xx` or `P-xx`) and updates its status.
- New code is fully covered by tests. At least 80% of the modified lines are covered (enforced by the diff coverage gate).
- Coverage thresholds in `vite.config.js` only go up. Lowering a threshold or bypassing a gate is debt: add it to `docs/DEBT.md` with the reason.
- Public contracts (save format in `localStorage`, exported module APIs) do not break without a migration.
- Architecture decisions are recorded in `docs/adr/` (Context, Decision, Consequences, Status).

## Commit messages

Short English sentence in the imperative, capitalized, no trailing period: `Extract profile storage from App`.
