# Level Up RPG (CodeWash)

Educational game for children: six mini-games (reading, math, writing, cleaning, memory, patterns) wrapped in an RPG with levels, bosses, achievements, themes and several player profiles.
It is a React 19 + Vite web app, shipped on Windows as a portable Electron executable.

This repository is the Code Wash Inc. cleanup of a vibe-coded prototype. The untouched version we received is tagged [`baseline`](../../tree/baseline).

## Quick start

```sh
./scripts/setup.sh        # Linux, macOS, WSL  (Windows: .\scripts\setup.ps1)
npm run dev               # http://localhost:5173
```

Requirements: Node.js 20 or newer (22 recommended, see `.nvmrc`), npm 10, a Chromium-based browser for the reading game (speech recognition).

## Commands

| Command                  | What it does                                                  |
| ------------------------ | ------------------------------------------------------------- |
| `npm run dev`            | Start the game in the browser with hot reload                 |
| `npm run electron:dev`   | Build, then open the game in the desktop window               |
| `npm run electron:build` | Build `release/LevelUpRPG-Portable.exe` (run it on Windows)   |
| `npm test`               | Run the test suite once                                       |
| `npm run test:watch`     | Run the tests on every file change                            |
| `npm run coverage`       | Tests with coverage, report in `coverage/index.html`          |
| `npm run lint`           | ESLint, zero warning allowed                                  |
| `npm run format`         | Format every file with Prettier                               |
| `npm run check`          | Everything the CI checks: lint, format, coverage gates, build |

Run `npm run check` before opening a pull request: if it passes locally, the CI passes.

## Quality gates

Every pull request runs `.github/workflows/ci.yml`. A red check blocks the merge.

- Lint (`eslint --max-warnings 0`) and format (`prettier --check`).
- Tests with global coverage thresholds (`vite.config.js`, `test.coverage.thresholds`). Thresholds only go up. Lowering one is debt and needs an entry in `docs/DEBT.md`.
- Diff coverage: at least 80% of the lines changed by the PR must be covered (`diff-cover`).
- Production build.

## Project layout

```
electron/        Electron main process (desktop window)
public/assets/   Images, sounds and theme assets, served as is
src/app/         Entry point and root component (App.jsx still holds most of the game state)
src/games/       Mini-games (SkillCard) and the phantom event
src/domain/      Pure game rules: combat, saves, XP, challenges, achievements
src/infra/       Access to the outside world: storage, clock, sound
src/ui/          Menus, drawers, modals, profile card, shared widgets, styles
src/data/        Game data: skills, mobs, themes, achievements, word lists
tests/unit/      Unit tests of the domain and infra modules
tests/characterization/  Tests that play the game through the UI and freeze its behavior
docs/            Project documentation (see below)
scripts/         Setup scripts
```

## Documentation

- [How we launched the project](docs/LAUNCH.md)
- [Team plan and ownership](docs/PLAN.md)
- [Contributing rules](CONTRIBUTING.md)
- [Microphone feature](docs/MICROPHONE_FEATURE.md) (original documentation)
