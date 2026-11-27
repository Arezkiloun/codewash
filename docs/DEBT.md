# Technical debt register

What is wrong with CodeWash, in which order we fix it, and the proof that each fix worked.

- `C-xx`: core zone (game logic, state, saves, mini-games). `P-xx`: platform zone (Electron, performance, sound, styles, build).
- Each ID links to its GitHub issue. One issue = one branch = one pull request that cites the ID and closes the issue.
- When an entry is fixed, it moves to [Fixed](#5-fixed-with-before-and-after) with its before and after measures.

## 1. Map: how the parts depend on each other

An arrow means "uses". Debt on a module spreads to every module above it.

```mermaid
flowchart TD
    EXE["electron/main.cjs<br/>desktop window<br/>P-03"] --> MAIN["src/app/main.jsx"]
    CI[".github/workflows<br/>CI and Windows build<br/>C-22, P-06"] -. builds .-> EXE
    MAIN --> APP["src/app/App.jsx<br/>carousel, menus<br/>C-01, C-04, C-17"]
    APP --> GAMES["src/games/<br/>registry, one folder per game,<br/>SkillCard draws the card<br/>C-10"]
    APP --> PHANTOM["src/games/PhantomEvent.jsx"]
    APP --> UI["src/ui/<br/>menus, drawers, modals, styles<br/>C-26, P-01, P-05, P-09, P-11"]
    APP --> DOMAIN["src/domain/<br/>pure rules: combat, saves, XP, achievements<br/>C-13, C-14"]
    GAMES --> DOMAIN
    APP --> PROFILE["src/app/useProfile.js<br/>profiles, saves, stats"]
    PROFILE --> DOMAIN
    PROFILE --> STORAGE["src/infra/storage.js<br/>localStorage"]
    PROFILE --> CLOCK
    APP --> BATTLE["src/app/useBattle.js<br/>hearts, battle, answers"]
    BATTLE --> DOMAIN
    BATTLE --> SOUND
    PHANTOM --> STORAGE
    PHANTOM --> CLOCK["src/infra/clock.js<br/>time"]
    DOMAIN --> RANDOM["src/infra/random.js<br/>randomness"]
    GAMES --> RANDOM
    APP --> SOUND["src/infra/soundManager.js<br/>music and effects<br/>P-02"]
    GAMES -. "new Audio in sounds.js (C-10)" .-> ASSETS
    SOUND --> ASSETS["public/assets/<br/>images and sounds<br/>P-04"]
    BATTLE --> VOICE["src/app/useVoice.js<br/>browser speech recognition, reading game"]
```

What breaks for the player when a part fails:

| Part                               | If it fails                                         | Entries          |
| ---------------------------------- | --------------------------------------------------- | ---------------- |
| `src/app/App.jsx`                  | Every screen and every game                         | C-01             |
| `src/domain/`, `src/infra/storage` | A child loses progress or sees wrong maths          | C-13, C-20       |
| `src/games/`                       | One mini-game; the others keep working              | C-10             |
| Sound and `public/assets/`         | Slow start, 241 MB to ship, no sound                | P-02, P-04       |
| Electron and CI                    | No exe delivered, or an exe that is not locked down | P-03, P-06, C-22 |
| Errors                             | A crash at school leaves no trace                   | C-04, P-10, P-11 |

Where the state lives: 23 `useState` in `App.jsx`, 8 in `useProfile.js`, module variables in `soundManager.js`, saves in `localStorage`.
Where the I/O happens: `localStorage` (only through `src/infra/storage.js`), time (`src/infra/clock.js`), audio (`soundManager.js`, plus `new Audio` in `SkillCard.jsx`), microphone (speech recognition in `App.jsx`), network (one Google font in `src/ui/index.css`).

## 2. Priority order

Risk = impact × likelihood, each rated Low (1), Medium (2) or High (3).
Priority comes from the risk: P1 = risk 9, or 6 with a high impact. P2 = risk 4 to 6. P3 = risk 3 or less.
Same risk: the cheapest first. Effort: S = hours, M = a day, L = several days.

| #   | ID                                                                                          | Priority | Where                                                  | Problem                                                                                                                                                              | Risk      | Effort | Status      |
| --- | ------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | ----------- |
| 1   | [C-22](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/6)  | P1       | Repository settings                                    | Merge gates are not enforced: no branch protection (no admin rights)                                                                                                 | H × H = 9 | S      | In progress |
| 2   | [P-04](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/7)  | P1       | `public/assets/`                                       | 241 MB of uncompressed assets, 200 MB of them in 121 WAV files, all shipped in the exe                                                                               | H × H = 9 | M      | Open        |
| 3   | [C-01](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/8)  | P1       | `src/app/App.jsx`                                      | God component: carousel and menus in one 770-line file                                                                                                               | H × H = 9 | L      | In progress |
| 4   | [P-03](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/12) | P1       | `electron/main.cjs`                                    | No preload, no `contextBridge`, no CSP                                                                                                                               | H × M = 6 | M      | Open        |
| 5   | [C-04](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/13) | P2       | `src/app/App.jsx` (`catch` blocks)                     | Errors are only `console.warn`                                                                                                                                       | M × H = 6 | S      | In progress |
| 6   | [P-09](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/14) | P2       | `src/ui/index.css:1`                                   | The game font is downloaded from Google at start: missing offline, third-party call                                                                                  | M × H = 6 | S      | Open        |
| 7   | [P-02](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/17) | P2       | `src/infra/soundManager.js`                            | Global mutable state (volume, music singleton), not testable                                                                                                         | M × H = 6 | M      | Done        |
| 8   | [P-10](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/18) | P2       | `src/app/App.jsx`, `electron/main.cjs`                 | No log file: errors in the packaged exe are invisible                                                                                                                | M × H = 6 | M      | Open        |
| 9   | [P-11](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/19) | P2       | `src/ui/modals/BugReportModal.jsx`                     | The bug report button does not send anything                                                                                                                         | M × H = 6 | M      | Open        |
| 10  | [P-07](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/21) | P2       | `package.json`                                         | 35 vulnerabilities reported by `npm audit` (26 high, 1 critical)                                                                                                     | M × M = 4 | S      | Open        |
| 11  | [P-05](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/22) | P2       | `src/ui/common/GlobalStyles.jsx`                       | 1,302 lines of CSS in a JavaScript string                                                                                                                            | M × M = 4 | M      | Open        |
| 12  | [P-01](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/23) | P3       | `src/ui/drawers/MenuDrawer_old.jsx`                    | Dead file, imported nowhere, duplicates `MenuDrawer`                                                                                                                 | L × H = 3 | S      | Open        |
| 13  | [P-06](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/24) | P3       | `.github/workflows/build-exe.yml`                      | Builds and releases on every push to `main` with `contents: write`; failed on all 3 merges                                                                           | L × H = 3 | S      | Open        |
| 14  | [C-14](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/26) | P3       | `src/domain/gameUtils.js` (`calculateXPToLevel`)       | The `difficulty` parameter is ignored                                                                                                                                | L × H = 3 | S      | Open        |
| 15  | [C-17](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/27) | P3       | `src/app/App.jsx` (icon buttons)                       | Menu, settings and fullscreen buttons have no accessible name                                                                                                        | L × H = 3 | S      | Open        |
| 16  | [C-13](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/28) | P3       | `src/domain/gameUtils.js` (`generateMathProblem`)      | A subtraction can show `0 - 1`, below zero for a child                                                                                                               | M × L = 2 | S      | Open        |
| 17  | [C-20](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/29) | P3       | `src/app/useProfile.js` (`resetProfile`)               | Reset writes the storage by hand then reloads the page: untestable                                                                                                   | M × L = 2 | S      | Open        |
| 18  | [C-10](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/30) | P3       | `src/games/sounds.js`                                  | `new Audio` created directly instead of using the sound manager                                                                                                      | L × M = 2 | S      | In progress |
| 19  | [C-18](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/32) | P3       | `src/domain/combat.js` (`resolveHit`)                  | After a death, the restored level adds up with the next level ups (4 back to 7)                                                                                      | L × M = 2 | S      | Open        |
| 20  | [C-26](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/34) | P3       | `src/ui/drawers/MenuDrawer.jsx`, `CosmeticsDrawer.jsx` | Functions of complexity 27 and 21, duplicated blocks between the two drawers                                                                                         | L × M = 2 | M      | Open        |
| 21  | [C-19](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/35) | P3       | `src/app/useProfile.js` (`verifyParent`)               | Forces a re-render with `setTimeout`                                                                                                                                 | L × L = 1 | S      | Open        |
| 22  | [P-08](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/36) | P3       | `src/ui/common/MobWithAura.jsx`                        | Complexity 11 (threshold 10)                                                                                                                                         | L × L = 1 | S      | Open        |
| 23  | [P-12](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/37) | P3       | `package.json` (`overrides`)                           | `vite` is replaced by a preview build, `rolldown-vite@7.2.5`                                                                                                         | L × L = 1 | S      | Open        |
| 24  | C-28                                                                                        | P3       | `src/app/useBattle.js`, `src/app/App.jsx`              | Memory and cleaning are special cases by name in `useBattle` and `App` (no damage numbers, no new round, friendly mob) instead of card options of the games registry | L × L = 1 | S      | Open        |

Accepted, not fixed: C-15 (level 0 gives odd results, unreachable since levels start at 1), C-21 (Minecraft names, the Themes mission was not chosen).

## 3. Risk matrix

| Impact ↓ / Likelihood → | Low                    | Medium           | High                         |
| ----------------------- | ---------------------- | ---------------- | ---------------------------- |
| **High**                |                        | P-03             | C-01, C-22, P-04             |
| **Medium**              | C-13, C-20             | P-05, P-07       | C-04, P-02, P-09, P-10, P-11 |
| **Low**                 | C-19, P-08, P-12, C-28 | C-10, C-18, C-26 | C-14, C-17, P-01, P-06       |

## 4. Attack plan

1. **Safety net** (done): characterization tests of saves, battles, profiles and the phantom. CI with lint, format, tests, coverage and build.
2. **Quick wins and gates** (S effort): C-22, P-01, P-06, P-09, C-04. Cheap, and they check the method: measure, fix, measure again.
3. **Make the game changeable**: C-05 then C-01 (hooks), then C-09 (one component per game), with C-06 and C-08. The trivia game and New game+ need them. Platform side: P-02, then P-03 and P-10, which the bug report (P-11) needs.
4. **Performance** (mission): P-04 and P-05, measured before and after (start time, exe size).
5. **Leftovers**: P3 entries if time allows. What stays open is the residual debt handed over to the next team.

## 5. Fixed, with before and after

| ID                                                                                          | Problem                                                                                                                            | Fix                                                                                                                                                                                                  | Proof                                                                                                                    | Before → after                                                                                                 |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| C-02                                                                                        | `localStorage` called directly from `App` and `PhantomEvent`                                                                       | `src/infra/storage.js` is the only access, keys in `STORAGE_KEYS`                                                                                                                                    | `tests/unit/infra/storage.test.js`, characterization tests unchanged                                                     | Direct calls: 29 → 0                                                                                           |
| C-11                                                                                        | Switching profile copied the stats and border of the previous profile                                                              | Stats and cosmetics reloaded on switch                                                                                                                                                               | `tests/characterization/App.profile.characterization.test.jsx`                                                           | Stats after a switch: the previous profile's → the right ones                                                  |
| [C-23](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/38) | With `npm run dev`, each kill and each death counted twice                                                                         | Side effects out of the state updaters (`updateStats` in `App.jsx`)                                                                                                                                  | Strict mode test in `tests/characterization/App.combat.characterization.test.jsx`                                        | Kills counted for 1 kill: 2 → 1                                                                                |
| [C-24](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/39) | Reading game: a wrong word never healed the boss, a death cost no level                                                            | The voice callback calls the latest handler through a ref                                                                                                                                            | `tests/characterization/App.reading.characterization.test.jsx`                                                           | Boss health after a wrong word: 48 → 60. Level after death: 5 → 4                                              |
| [C-05](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/9)  | Combat rules in a 370-line handler of `App`, testable only through the UI. Two answers in the same render counted once             | `resolveHit`, `planHit` and `resolveWrongAnswer` in `src/domain/combat.js`. `App` plays the effects and starts from the latest state                                                                 | `tests/unit/domain/combat.test.js`, same-render tests in `tests/characterization/App.reading.characterization.test.jsx`  | Wrong-answer handler: 46 → 29 lines. Two quick words: 1 hit and 1 heart counted → 2                            |
| [C-25](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/33) | Reading game: the microphone never restarted by itself, and after it stopped the mic button could not start it again               | `useVoice` reads the current battle through a ref, and forgets a recognition that ended                                                                                                              | `tests/unit/app/useVoice.test.js`, restart test in `tests/characterization/App.reading.characterization.test.jsx`        | Restarts after the recognition stops during a battle: 0 → 1                                                    |
| [C-06](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/15) | `Math.random` called directly in 34 places: tests had to replace the global                                                        | `src/infra/random.js` is the single access (`float`, `int`, `pick`), tests can swap its source with `random.use`                                                                                     | `tests/unit/infra/random.test.js`, characterization tests unchanged                                                      | Direct calls outside `random.js`: 34 → 1 (`soundManager.js`, Platform zone, left to P-02)                      |
| [C-09](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/10) | Six mini-games in one component (one function of complexity 107). A new game meant editing it                                      | One folder per game in `src/games/`, listed in `src/games/registry.js` with its screen and its challenge. `SkillCard` draws the card and the screen of the game                                      | `tests/unit/games/`, characterization tests and snapshots unchanged                                                      | `SkillCard.jsx`: 1,111 → 496 lines, worst function 107 → 65, games inside 6 → 0                                |
| [C-12](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/25) | A wrong spelling never hurt the player, a wrong math answer did                                                                    | Writing and math share `useTypedAnswer`: a wrong typed answer costs a heart in both                                                                                                                  | `tests/unit/games/WritingGame.test.jsx`                                                                                  | Hearts lost on a wrong spelling: 0 → 1                                                                         |
| [C-08](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/16) | One mob field per game (`readingMob`, `mathMob`...). The mob recorded as defeated and its sound were not the one shown on the card | One field per card: `currentMob` and `currentMobAura`. Old saves keep their card mob through `upgradeSkill`                                                                                          | `tests/unit/domain/profileSave.test.js`, `tests/unit/domain/combat.test.js`, save snapshots updated                      | Mob fields per skill: 10 → 3. Defeated mob = shown mob: no → yes                                               |
| [P-02](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/17) | Global mutable state (volume, music singleton), not testable                                                                       | State moved into `createSoundManager()`, audio factory injected; named exports delegate to a default instance                                                                                        | `tests/unit/infra/soundManager.test.js` (24), `tests/unit/infra/soundManager.instances.test.js` (8), PR #72              | Mutable module variables: 2 → 0. Direct unit tests: 0 → 32. Line coverage of `soundManager.js`: 98.7 % → 100 % |
| C-27                                                                                        | The Perfectionist achievement could never be unlocked: `perfectMemoryGames` was never counted                                      | The memory game reports a win without a missed pair as `PERFECT`, `useBattle` counts it                                                                                                              | `tests/unit/games/MemoryGame.test.jsx`, `tests/unit/app/useBattle.test.js`                                               | Perfect memory games counted: always 0 → 1 per perfect game. Perfectionist: impossible → unlockable            |
| [C-03](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/11) | Saves had no format version: the next format change could not be migrated safely                                                   | Every save writes its format, `version: 2` (`SAVE_VERSION`). `migrateSave` brings an older save to the current format one version at a time before it is read; the C-08 field move is the 1 → 2 step | `tests/unit/domain/profileSave.test.js` (`migrateSave`), `tests/unit/app/useProfile.test.js`, characterization snapshots | Saves with a format version: 0 → all. Format changes with a named, tested migration: 0 → 1 (1 → 2)             |
| [C-07](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/20) | `recordLoginDate` read `new Date()` directly, and `useProfile` repeated its logic                                                  | `recordLoginDate` takes the day, `useProfile` gives it `clock.today()`                                                                                                                               | `tests/unit/domain/achievementUtils.test.js`, `tests/unit/app/useProfile.test.js`                                        | Direct time reads in `src/domain/`: 1 → 0                                                                      |
| [C-16](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/31) | Login days were UTC days: playing at 00:30 in France counted for the day before                                                    | `clock.today()` gives the local calendar day                                                                                                                                                         | `tests/unit/infra/clock.test.js`, `tests/unit/app/useProfile.test.js`                                                    | Login at 00:30 in Paris on 16 January: recorded on the 15th → the 16th                                         |

Partly fixed (still in the priority order above):

| ID                                                                                          | Done so far                                                                                                                                                                               | Before → after                                                                     |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [C-01](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/8)  | `App.jsx` lost its storage, save and combat rules. Profiles, saves and stats moved to the `useProfile` hook, hearts, battles and answers to `useBattle`, speech recognition to `useVoice` | 1,681 → 766 lines, complexity 286 → 93, worst function 31 → 16, `useState` 31 → 13 |
| [C-10](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/30) | The sounds of the games are played from one module, `src/games/sounds.js`. Left: play them through the sound manager once it exposes a sound effect function (Platform zone)              | `new Audio` in `SkillCard.jsx`: 6 → 0, in `src/games/`: 1 module                   |
| [C-04](https://github.com/EpitechBachelorPromo2028/B-ING-300-PAR-3-1-codewash-29/issues/13) | No more false save warnings on a fresh profile                                                                                                                                            | Warnings at first start: 2 → 0                                                     |

## 6. Measures

Before: the prototype (tag `baseline`), formatted like the current code. After: `main` on 26/11/2026 merged with the Core pull requests open that day (#76 to the changelog PR), measured with the same tools. The Platform pull requests still open (#80 to #89) are not in it.

| Measure                                 | Before (tag `baseline`)     | After (26/11/2026)                                                                                              | Tool                                    |
| --------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Line coverage of `src/`                 | 0%                          | 95.8% (branches 86.2%, functions 81.6%)                                                                         | Vitest + v8 (`npm run coverage`)        |
| Tests                                   | 0                           | 375                                                                                                             | Vitest (`npm test`)                     |
| Most complex function                   | 107 (`SkillCard`)           | 65 (`SkillCard`)                                                                                                | ESLint `complexity` (`npm run metrics`) |
| Functions over complexity 10            | 14                          | 13                                                                                                              | ESLint `complexity` (`npm run metrics`) |
| `App.jsx`                               | 1,681 lines, complexity 286 | 766 lines, complexity 93                                                                                        | `npm run metrics`                       |
| `SkillCard.jsx`                         | 1,111 lines, complexity 207 | 496 lines, complexity 72, no game inside                                                                        | `npm run metrics`                       |
| Duplication                             | 2.53% (144 lines)           | 1.0%                                                                                                            | jscpd (`scripts/static-ratchet.mjs`)    |
| Source files / lines (`src/`, no tests) | 24 / 8,106                  | 60 / 8,864                                                                                                      | `npm run metrics`                       |
| Sum of cyclomatic complexity            | 912                         | 940                                                                                                             | ESLint `complexity` (`npm run metrics`) |
| `npm audit` vulnerabilities             | 31                          | 36. The 5 more are Vitest and its coverage tool (development only, not in the exe); P-07 (#66) lowers the count | `npm audit`, same database on 26/11     |
| Assets                                  | 241 MB                      | 241 MB (P-04 open)                                                                                              | `npm run metrics`                       |
| Mini-games / languages                  | 6 / 1                       | 7 / 2                                                                                                           | `src/games/registry.js`, `src/i18n/`    |
| Debt entries fixed                      | 0                           | 15 (Fixed table above), 2 accepted                                                                              | This register                           |
| Checks on every pull request            | none                        | lint, format, tests with coverage thresholds, 80% of changed lines covered, build, static analysis ratchet      | `.github/workflows/`                    |

The size grows with the new features (trivia, a second language, save migrations, shared game helpers). The risk went down where it was: the two god components lost their rules and their games (C-01, C-09), every rule is tested alone, and a change that breaks the game's behavior fails the characterization tests.

Reproduce:

```sh
npm run coverage                      # coverage
npm run metrics                       # size, complexity, assets of the current code
scripts/metrics.sh src now            # duplication (jscpd) and dependency graph (madge)
# Baseline, formatted like the current code so line counts compare:
git worktree add ../codewash-baseline baseline
npx prettier --config .prettierrc.json --write ../codewash-baseline/src
npm run metrics -- ../codewash-baseline
```
