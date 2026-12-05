# Level Up RPG (CodeWash)

Educational game for children: seven mini-games (reading, math, writing, cleaning, memory, patterns, trivia) wrapped in an RPG with levels, bosses, achievements, themes and several player profiles.

The trivia game takes its questions from [Open Trivia DB](https://opentdb.com). Offline, or if the service does not answer within 5 seconds, it plays with a built-in set of questions.

It is a React 19 + Vite web app, shipped on Windows as a portable Electron executable.

This repository is the Code Wash Inc. cleanup of a vibe-coded prototype. The untouched version we received is tagged [`baseline`](../../tree/baseline).

## Context and team

Epitech project (software engineering module), done in a team of two.

- **Arezki Lounis**: platform layer: Electron desktop packaging, sound management, themes and styling, in-game bug reporting, performance, and the technical debt register (`docs/DEBT.md`). Wrote `scripts/metrics.sh` to measure duplication (jscpd), cyclomatic complexity (ESLint) and dependency graphs (madge) against the `baseline`.
- **Théo Busiris**: core game logic, save and storage, trivia mini-game.

Method: no rewrite. Characterization tests first, then small reviewed pull requests, each one green on CI.

## For players and parents

- **What it is:** a game for children. Each card is a mini-game; answering right defeats monsters, earns levels, badges and achievements. Several children can play on the same computer, each with their own profile.
- **How to play on Windows:** open `LevelUpRPG-Portable.exe`. Nothing to install. The team builds it with the "Build Windows EXE" workflow (GitHub, Actions tab, the file is in the artifacts of a run). Windows may warn about an unknown app, since the file is not signed.
- **What it needs:** a microphone for the reading game, internet only for new trivia questions (it plays offline with built-in ones).
- **Language:** English or French, with the language button of the main menu.
- **Progress:** saved on this computer only, per profile. Nothing about the child is sent anywhere, except a bug report the player chooses to send.

Step-by-step launch guide, without any code: [docs/RUNBOOK.md](docs/RUNBOOK.md) (in French). How the game is built, with diagrams: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## For developers

### Quick start

```sh
./scripts/setup.sh        # Linux, macOS, WSL  (Windows: .\scripts\setup.ps1)
npm run dev               # http://localhost:5173
```

Requirements: Node.js 20 or newer (22 recommended, see `.nvmrc`), npm 10, a Chromium-based browser for the reading game (speech recognition).

### Commands

Run `make` to list them. Without `make` (Windows), use the npm command of the same line.

| `make`            | npm                      | What it does                                                  |
| ----------------- | ------------------------ | ------------------------------------------------------------- |
| `make install`    | `scripts/setup.sh`       | Check Node and install the dependencies                       |
| `make play`       | `npm run dev`            | Play in the browser with hot reload                           |
| `make desktop`    | `npm run electron:dev`   | Build, then open the game in the desktop window               |
| `make exe`        | `npm run electron:build` | Build `release/LevelUpRPG-Portable.exe` (run it on Windows)   |
| `make test`       | `npm test`               | Run the test suite once                                       |
| `make test-watch` | `npm run test:watch`     | Run the tests on every file change                            |
| `make coverage`   | `npm run coverage`       | Tests with coverage, report in `coverage/index.html`          |
| `make lint`       | `npm run lint`           | ESLint, zero warning allowed                                  |
| `make format`     | `npm run format`         | Format every file with Prettier                               |
| `make check`      | `npm run check`          | Everything the CI checks: lint, format, coverage gates, build |
| `make metrics`    | `npm run metrics`        | Size, complexity and assets, written to `reports/`            |
| `make clean`      | -                        | Remove `dist/`, `release/`, `coverage/`, `reports/`           |

The `make` targets install the dependencies first on a fresh clone.

Run `make check` before opening a pull request: if it passes locally, the CI passes.

### Quality gates

Every pull request runs `.github/workflows/ci.yml`. A red check blocks the merge.

- Lint (`eslint --max-warnings 0`) and format (`prettier --check`).
- Tests with global coverage thresholds (`vite.config.js`, `test.coverage.thresholds`). Thresholds only go up. Lowering one is debt and needs an entry in `docs/DEBT.md`.
- Diff coverage: at least 80% of the lines changed by the PR must be covered (`diff-cover`).
- Production build.
- Every commit of the pull request follows Conventional Commits (`scripts/check-commits.mjs`).

### Project layout

```
electron/        Electron main process (desktop window)
public/assets/   Images, sounds and theme assets, served as is
src/app/         Entry point, root component, and its hooks: useProfile (profiles, saves, stats), useBattle (hearts, battles, answers), useVoice (speech recognition)
src/games/       Mini-games: registry, one folder per game, SkillCard (the card around a game), phantom event
src/domain/      Pure game rules: combat, saves, XP, challenges, achievements
src/infra/       Access to the outside world: storage, clock, randomness, sound, trivia questions
src/ui/          Menus, drawers, modals, profile card, shared widgets, styles
src/i18n/        Languages: one file per language (texts and reading words), language menu
src/data/        Game data: skills, mobs, themes, achievements, word lists
tests/unit/      Unit tests of the domain and infra modules
tests/characterization/  Tests that play the game through the UI and freeze its behavior
docs/            Project documentation (see below)
scripts/         Setup scripts
```

### Languages

The game is in English and French: the language button of the main menu switches every text, the words of the reading game and the language of the speech recognition. The choice is saved.

To add a language, copy `src/i18n/fr.js` to `src/i18n/<code>.js`, translate its texts and reading words, then add one line to `LANGUAGES` in `src/i18n/index.js`. A missing text falls back to English, and `tests/unit/i18n/i18n.test.jsx` lists the texts a language still misses.

## Documentation

- [Architecture, with diagrams](docs/ARCHITECTURE.md)
- [How to add a mini-game](docs/HOW_TO_ADD_A_GAME.md)
- [How to add a theme](docs/HOW_TO_ADD_A_THEME.md), no programming needed
- [Architecture decisions](docs/adr/) (ADR)
- [Technical debt register, with before and after measures](docs/DEBT.md)
- [Launch guide for non-developers](docs/RUNBOOK.md) and [bug reports](docs/BUG_REPORTING.md) (in French)
- [Performance measures](docs/PERFORMANCE.md)
- [How we launched the project](docs/LAUNCH.md)
- [Team plan and ownership](docs/PLAN.md)
- [Contributing rules](CONTRIBUTING.md)
- [Microphone feature](docs/MICROPHONE_FEATURE.md) (original documentation)
