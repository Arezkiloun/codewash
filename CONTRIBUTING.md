# Contributing

## Workflow

1. Every change starts from an issue of the GitHub project: one issue per entry of `docs/DEBT.md` (`C-xx`, `P-xx`) or per feature.
2. Branch from `main`, named after the type and the issue: `fix/C-25-voice-restart`, `refactor/C-09-one-game-per-component`, `feat/trivia`.
3. Keep one intent per pull request and keep it small. Fill the template and add `Closes #<issue>`.
4. Run `npm run check` before pushing. It runs exactly what the CI runs.
5. The other zone reviews the pull request (ownership table in `docs/PLAN.md`). No merge without their approval and a green CI. Merge with a merge commit so each small commit stays in the history.

## Rules

- No refactoring without characterization tests that freeze the current behavior first.
- Every refactoring references the debt item it addresses in `docs/DEBT.md` (`C-xx` or `P-xx`) and updates its status.
- New code is fully covered by tests. At least 80% of the modified lines are covered (enforced by the diff coverage gate).
- Coverage thresholds in `vite.config.js` only go up. Lowering a threshold or bypassing a gate is debt: add it to `docs/DEBT.md` with the reason.
- Public contracts (save format in `localStorage`, exported module APIs) do not break without a migration.
- Architecture decisions are recorded in `docs/adr/` (Context, Decision, Consequences, Status).

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): short sentence`, in English, imperative, lowercase, no trailing period. The CI checks every commit of a pull request (`scripts/check-commits.mjs`); merge commits are skipped.

- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `ci`, `chore`.
- Scope: the area touched, such as `combat`, `save`, `voice`, `sound`, `electron`, `debt`.
- Examples: `fix(voice): call the latest hit handler from the voice callback`, `refactor(combat): extract combat rules into a domain module`.
