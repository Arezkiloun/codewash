# C04. One folder per mini-game, listed in a games registry

Status: Accepted

## Context

The six mini-games of the prototype were written inside `SkillCard.jsx` (1,111 lines in the prototype, formatted): each one as an `if` on the skill id, with its own state, timers and sounds mixed with the card. Their challenges were built by a chain of `if` on the game type in `App.jsx` (`generateChallenge`). Adding a game, which the client asked for (trivia, New game+), meant editing the card, `App` and that chain, with no test able to say what else broke. The same knowledge, "which game shows which mob field", was also copied in two places (see C03).

## Decision

- Each mini-game lives in `src/games/<id>/`: its battle screen (`<Name>Game.jsx`), the code only it uses, and an `index.js` that describes it.
- `src/games/registry.js` lists the games by id. An entry gives the screen (`Game`), the function that makes a round (`createChallenge(difficulty)`) and optional card options (`fullCard`, `battleInfo`, `fixedDifficulty`).
- `SkillCard` only draws the card (mob, health, level, difficulty, battle panel) and shows the screen of the registry entry. `useBattle` asks the registry for the next round. Neither knows a game by name for a standard game.
- A game answers through one callback: `onAnswer()` for a right answer, `onAnswer('WRONG')` for a wrong one. Levels, mobs, bosses, badges, stats and saves stay in the domain (`src/domain/combat.js`), shared by every game.
- Shared pieces of the screens go to `src/games/`: `ChallengeBox`, `useTypedAnswer` (math and writing), `sounds.js`.
- The card itself stays data: one entry per skill in `SKILL_DATA` and one name per theme in `THEME_CONFIG` (`src/data/gameData.jsx`). A test checks that every skill has a game and a name in every theme.

We did not make games plugins loaded at run time: the list is small, known at build time, and a static import keeps the build and the tests simple.

## Consequences

- Adding a game is a folder, one registry line and one card entry, described in [HOW_TO_ADD_A_GAME.md](../HOW_TO_ADD_A_GAME.md). Trivia was added this way: 7 files, no change to `App.jsx`, `SkillCard.jsx` or `useBattle.js`.
- `SkillCard.jsx`: 1,111 → 496 lines, most complex function 107 → 65, games inside 6 → 0. Each game screen is tested alone (`tests/unit/games/`).
- Memory and cleaning still have a few special cases in `useBattle.js` and `App.jsx` (no damage numbers, no new round after a win, a friendly mob). Moving them into card options is left as debt (C-28 in [DEBT.md](../DEBT.md)): they do not block a new standard game.
- The registry is the single place a new game is declared: forgetting it, or a theme name, fails a test before it reaches a player.
