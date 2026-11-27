# How to add a mini-game

A mini-game lives in its own folder, `src/games/<id>/`, and is listed in the games registry. The card around it, the mobs, levels, bosses, badges, loot, stats, achievements and saves come for free: you do not touch `App.jsx`, `SkillCard.jsx` or `useBattle.js`. The trivia game was added this way (7 files, none of these three).

The steps below add a fictional game, `colors` (name the color of a word), as an example.

## 1. Write the battle screen

`src/games/colors/ColorsGame.jsx` receives these props from the card:

| Prop                                      | What it is                                                                   |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| `challenge`                               | The current round, made by your `createChallenge` (step 2)                   |
| `difficulty`                              | Difficulty of the battle, 1 to 7                                             |
| `themeData`                               | The active theme (`THEME_CONFIG` in `src/data/gameData.jsx`), for its images |
| `isBattling`                              | `true` while the battle runs                                                 |
| `isListening`, `spokenText`, `onMicClick` | Speech recognition, only used by the reading game                            |
| `onAnswer`                                | Call it when the player answers                                              |

How to answer:

- `onAnswer()`: right answer. The mob takes a hit, and the card asks your `createChallenge` for the next round.
- `onAnswer('WRONG')`: wrong answer. The player loses a heart; against a boss, the boss heals instead. With no heart left, the player dies and loses a level.

Reuse what exists: `ChallengeBox` and `ChallengeWord` (`src/games/ChallengeBox.jsx`) for the question, `useTypedAnswer` (`src/games/useTypedAnswer.js`) for a typed answer, `src/games/sounds.js` for sounds. Never call `Math.random`, `Date` or `fetch` directly: use `random` (`src/infra/random.js`) and `clock` (`src/infra/clock.js`), and put any network call in a module of `src/infra/` with a timeout and an offline fallback, like `src/infra/trivia.js`. Texts go through `useT()` (step 5).

## 2. Add the registry entry

`src/games/colors/index.js`:

```js
import ColorsGame from './ColorsGame';
import { createColorChallenge } from './challenge';

export const colorsGame = {
  id: 'colors',
  Game: ColorsGame,
  // One round: what the card shows, and the answer your screen checks
  createChallenge: (difficulty) => createColorChallenge(difficulty), // { type: 'colors', question, answer }
};
```

Optional card options, only if the game needs them:

- `fullCard: true`: the screen takes the whole card (memory).
- `battleInfo: false`: no side panel with the mob (memory, cleaning).
- `fixedDifficulty: true`: no difficulty buttons (cleaning).

Then add `colorsGame` to the list in `src/games/registry.js`.

## 3. Add the card

Add an entry to `SKILL_DATA` in `src/data/gameData.jsx`. Copy the trivia one and change these fields (`accent`, `boss` and `mobOffset` are not read by the game anymore):

| Field             | Example                                     | Meaning                                                            |
| ----------------- | ------------------------------------------- | ------------------------------------------------------------------ |
| `id`              | `'colors'`                                  | Key of the skill in the saves. Never change it later               |
| `challengeType`   | `'colors'`                                  | Must be the `id` of your registry entry                            |
| `name`, `class`   | `'Colors'`                                  | Name on the card                                                   |
| `fantasyName`     | `'Dye Vat'`                                 | RPG name under it                                                  |
| `actionName`      | `'Paint!'`                                  | Start button                                                       |
| `taskDescription` | `'Name the colors to defeat the monsters!'` | Text before the battle                                             |
| `img`             | `BASE_ASSETS.skillIcons['Colors']`          | Icon: add it to `BASE_ASSETS.skillIcons`, file in `public/assets/` |
| `colorStyle`      | `{ background: 'linear-gradient(...)' }`    | Card gradient; its colors also give the buttons'                   |
| `hasChallenge`    | `true`                                      | A new round after each right answer                                |

If the difficulty changes the content (word length, number of cards...), add a `colors` entry to `DIFFICULTY_CONTENT` in the same file and read it in `createChallenge`.

## 4. Name it in every theme

Each theme of `THEME_CONFIG` (`src/data/gameData.jsx`) names every skill: add `colors: { name: '...', boss: '...' }` under `skills` in each of them. A test fails if a theme misses it.

## 5. Translate it

- Card texts (`name`, `fantasyName`, `actionName`, `taskDescription`): add each English text as a key in `src/i18n/fr.js`, with its French version.
- Texts of your screen: `const { t } = useT();` (`src/i18n`), keys `colors.*` in `src/i18n/en.js` and `src/i18n/fr.js`.

`tests/unit/i18n/i18n.test.jsx` lists the texts French still misses.

## 6. Test it

- `tests/unit/games/ColorsGame.test.jsx`: a right answer calls `onAnswer()`, a wrong one `onAnswer('WRONG')`. See `tests/unit/games/MathGame.test.jsx`.
- `tests/unit/games/registry.test.js`: add `'colors'` to the expected list of games.
- The characterization snapshot of a fresh profile gains the new skill. Run `npx vitest run -u tests/characterization/App.characterization.test.jsx`, then check with `git diff` that the only change is the new skill.
- `make check` (lint, format, tests with coverage thresholds, build). The CI also wants 80% of your changed lines covered.

## What you get without more code

- Levels, XP, mobs, minibosses and bosses, badges every 20 levels, loot, death and lost levels: `src/domain/combat.js`.
- Stats and achievements (mobs defeated, bosses, levels, badges...): every achievement that counts skills counts the new one.
- Saves: the skill is saved with the others. An existing profile gets it at level 1 when it loads, without a save migration (a new skill is a new key, see `migrateSave` in `src/domain/profileSave.js` for real format changes).

Why it works this way: [ADR C04, games registry](adr/C04-games-registry.md). The layers around it: [ARCHITECTURE.md](ARCHITECTURE.md).
