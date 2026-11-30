# Changelog

Versions follow [Semantic Versioning](https://semver.org): 1.0.0 is the prototype as received (tag `baseline`), then one minor version per day of merges. The versions are documentation only: no git tag is created, since a `v*` tag starts the Windows build and a release.

## 1.7.0 (2026-11-30)

### Added

- Two themes, Fantasy and Sci-Fi, a visible scroll bar in the theme menu, and `docs/HOW_TO_ADD_A_THEME.md` for non-developers (#59).

### Fixed

- The Spy theme showed the Minecraft background and a placeholder logo; K-Pop, Pokemon and Spy showed a broken image on the back of the memory cards (#59).
- The debt register lost the tables duplicated by merges, and its statuses follow the closed issues.

## 1.6.0 (2026-11-27)

### Added

- Trivia mini-game on Open Trivia DB, with a 5 second timeout and 15 built-in questions offline (#90).
- The game in English and French: language menu, French reading words and speech recognition (#91).
- Trivia named in every theme; save format version with step-by-step migrations (C-03); `docs/ARCHITECTURE.md`, `docs/HOW_TO_ADD_A_GAME.md`, ADR C04, a README section for players and parents; this changelog and the final measures.
- A CI check that every commit of a pull request follows Conventional Commits (#48).
- Platform zone: preload bridge and CSP (#80), Platform ADRs (#81), local VT323 font (#82), loading screen (#83), loading measures (#86), build guide (#75), bug report sent to Discord (#89).

### Changed

- Battles, voice and hearts moved out of `App` into `useBattle` and `useVoice` (C-01, #76).
- Randomness injectable through `src/infra/random.js` (C-06), one mob field per card (C-08) (#77).
- Every mini-game in its own folder, listed in a games registry; `SkillCard` only draws the card (C-09, C-10 in part, #78, #87).
- Global styles moved from a JS string to a CSS file (P-05, #84).
- The parent check no longer forces a second render (C-19).

### Fixed

- The microphone restarts after a pause of the speech recognition (C-25, #76).
- A wrong spelling costs a heart, like a wrong math answer (C-12, #87).
- The Perfectionist achievement can be unlocked (C-27).
- Login days are local days, read through the clock (C-07, C-16).
- A subtraction never goes below zero (C-13); every icon button of the main screen has a name for screen readers (C-17); save, trivia and fullscreen warnings reach the logs sent with a bug report (C-04).
- UI and mob sounds served from the expected paths (#79); npm vulnerabilities fixed without breaking changes (P-07, #66), with the count corrected in the register (#74).

### Removed

- `src/data/assets.js`, unused (#88).

## 1.5.0 (25/11/2026)

### Changed

- Sound state moved into `createSoundManager()`, with injectable audio (P-02, #72).

## 1.4.0 (24/11/2026)

### Removed

- Unused `MenuDrawer_old` component (P-01, #73).

## 1.3.0 (23/11/2026)

### Added

- Static analysis in CI that refuses more duplication, complex functions or vulnerabilities than before (#63).
- Makefile to install, play, test and build (#57); test reporter with the key metrics (#53).
- Debt register ordered by priority, with impact map and before/after (#54); contributing rules (#55); team plan (#61); launch and bug report guides (#68); performance baseline (#67).

### Changed

- Save loading extracted to `src/domain/profileSave.js` and validated (C-03 in part, #4).
- Combat rules extracted to `src/domain/combat.js` (C-05, #5), with the wrong answer and death rules (#69).
- `src/` grouped by responsibility, tests moved to `tests/` (#52).
- Profiles, saves and stats moved into the `useProfile` hook (C-01 in part, #70).
- The Windows executable is built only on a `v*` tag or by hand (P-06, #65).

### Fixed

- Kills and deaths counted twice in development; the voice callback used an old handler (C-23, C-24, #51).

### Removed

- Copy of the logger test left in `src/` (#71).

## 1.2.0 (20/11/2026)

### Added

- Logger with a bounded error buffer (P-10, #60).

## 1.1.0 (16/11/2026)

### Added

- Characterization tests that freeze the behavior of the game, and a storage module as the only access to `localStorage` (C-02, #3).
- CI on self-hosted runners (#1).

### Changed

- The untouched copy of the project is ignored by git (#2).

## 1.0.0 (10/11/2026)

The prototype as received from the client (tag `baseline`).
