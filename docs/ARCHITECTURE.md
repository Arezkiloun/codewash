# Architecture

How the game is built, in pictures. The first two sections are for everyone; the rest is for developers.

## 1. What runs where

The game is a web page. On Windows it opens in its own window (Electron); developers can also play it in a browser. There is no server of ours and no account: progress stays on the computer.

```mermaid
flowchart LR
    player([Child or parent]) --> window["Game window<br/>Electron on Windows, or a browser"]
    window --> game["The game<br/>React app, src/"]
    game <--> saves[("Saves on the computer<br/>localStorage")]
    game -. questions, 5 s max .-> trivia["Open Trivia DB<br/>internet, optional"]
    game -. words spoken .-> speech["Speech recognition<br/>of the browser"]
```

- Without internet, the trivia game plays with 15 built-in questions. Everything else works offline.
- Speech recognition (reading game) is a feature of Chromium-based browsers and of the Electron window. Without it, the microphone button says "Mic not available".
- The only data that leaves the computer on purpose is the bug report a player chooses to send (Platform zone, see [BUG_REPORTING.md](BUG_REPORTING.md)).

## 2. The pieces of the code

```mermaid
flowchart TD
    app["src/app<br/>App and its hooks:<br/>useProfile, useBattle, useVoice"]
    games["src/games<br/>card + one folder per mini-game"]
    ui["src/ui<br/>menus, drawers, modals"]
    i18n["src/i18n<br/>English and French texts"]
    domain["src/domain<br/>game rules, pure functions"]
    infra["src/infra<br/>outside world: storage, clock,<br/>randomness, sound, trivia API, logger"]
    data["src/data<br/>skills, mobs, themes,<br/>achievements, words"]

    app --> games & ui & domain & infra
    games --> domain & infra & ui
    ui --> domain
    domain --> infra
    app & games & ui & i18n --> data
    domain & infra --> data
    i18n --> infra
```

`app`, `games` and `ui` also use `i18n` for their texts.

| Folder       | Holds                                            | Rule                                                                                                                                                                         |
| ------------ | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app`    | The root component and the hooks of its state    | Wires everything; no game rule of its own                                                                                                                                    |
| `src/games`  | The card and the mini-games, the games registry  | A game never touches the saves; it answers through `onAnswer` ([ADR C04](adr/C04-games-registry.md))                                                                         |
| `src/domain` | Combat, XP, levels, saves, achievements          | Pure functions: no React, no storage, no sound. Randomness and logs only through `src/infra/random.js` and `src/infra/logger.js` ([ADR C03](adr/C03-pure-domain-modules.md)) |
| `src/infra`  | Storage, clock, randomness, sound, network, logs | The only code that reads the time, `localStorage`, the network or plays audio, so tests can replace it                                                                       |
| `src/data`   | Static game data                                 | Imports nothing                                                                                                                                                              |
| `src/i18n`   | One file per language, language menu             | A missing text falls back to English                                                                                                                                         |
| `src/ui`     | Menus, drawers, modals, shared widgets           | Shows state it is given                                                                                                                                                      |

## 3. What happens when the player answers

```mermaid
sequenceDiagram
    actor Player
    participant Game as Game screen (src/games)
    participant Card as SkillCard
    participant Battle as useBattle
    participant Combat as domain/combat.js
    participant Profile as useProfile
    participant Storage as infra/storage

    Player->>Game: types, clicks or speaks
    Game->>Card: onAnswer() or onAnswer('WRONG')
    Card->>Battle: handleSuccessHit(skill, answer)
    alt right answer
        Battle->>Combat: planHit, resolveHit
        Combat-->>Battle: next skill state + events (defeated, level up, badges)
        Battle->>Profile: new skills, stats of the defeat
        Battle-->>Player: damage, sounds, loot, next round
    else wrong answer
        Battle->>Combat: resolveWrongAnswer
        Combat-->>Battle: one heart less, or the boss healed, or death and a level lost
    end
    Profile->>Storage: save { version, skills, theme, stats }
    Battle-->>Player: achievement toast if one is unlocked (checked by App)
```

In the reading game the answer comes from `useVoice` (speech recognition) instead of the screen; the rest is the same.

## 4. Saves

Each of the 3 profiles has one save in `localStorage`, under `heroSkills_v23_p<profile>`. Other keys hold the profile names, the current profile, the parent check, the borders, the language and the phantom timer (`STORAGE_KEYS` in `src/infra/storage.js`).

```mermaid
flowchart LR
    raw["Saved text<br/>heroSkills_v23_p1"] --> parse[JSON.parse]
    parse --> migrate["migrateSave<br/>version 1 → 2 → ..."]
    migrate --> upgrade["upgradeSkill<br/>fills missing fields"]
    upgrade --> sanitize["sanitizeSkill<br/>resets invalid numbers"]
    sanitize --> state[Game state]
    state -->|every change| write["Save written with<br/>version: 2"]
    write --> raw
```

- Every save carries its format version. A change of format adds one step to `MIGRATIONS` in `src/domain/profileSave.js`; older saves go through every step, in order.
- A corrupted or hand-edited save never crashes the game: unreadable parts fall back to fresh values, with a warning in the console.
- A new skill needs no migration: a profile without it gets it at level 1.

## 5. Mini-games

Every game is a folder of `src/games/` listed in `src/games/registry.js`. The card, mobs, levels, bosses, badges, stats and saves are shared. To add one: [HOW_TO_ADD_A_GAME.md](HOW_TO_ADD_A_GAME.md). Why: [ADR C04](adr/C04-games-registry.md).

## 6. Tests and quality gates

- `tests/characterization/`: play the game through its interface and freeze what it does, so a refactoring that changes the behavior fails ([ADR C01](adr/C01-characterization-tests.md)).
- `tests/unit/`: the domain, infra, games and hooks, one file per module.
- Every pull request runs the CI: lint, format, tests with coverage thresholds, 80% of the changed lines covered, build, and a static analysis that refuses more duplication, complex functions or vulnerabilities than before. `make check` runs the same checks locally.

## 7. Decisions

The architecture decisions and their reasons are in [`docs/adr/`](adr/): C01 to C04 for the game code (Core zone), the `P` files for the Platform zone (desktop window, security, build). The known weaknesses left, with their priority, are in [DEBT.md](DEBT.md).

## Where to start reading

1. `src/app/App.jsx`: the screen and how the hooks are wired.
2. `src/app/useBattle.js`: a battle from start to end.
3. `src/games/registry.js`, then one game, for example `src/games/math/`.
4. `src/domain/combat.js`: the rules of a hit.
