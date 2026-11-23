# C03. Move game rules out of App into pure domain modules

Status: Accepted

## Context

The rules that decide what happens in the game (upgrading an old save, damage, XP, level ups, badges, boss and miniboss defeats) were written inside `App.jsx`: a 180-line save loader and a 230-line state updater in `handleSuccessHit`. They could only be tested by rendering the whole app and playing through the UI, and every change risked breaking a rule nobody could see.

## Decision

- Rules move to `src/domain/`, one module per concern: `profileSave.js` (reading and upgrading saves), `combat.js` (resolving a hit, recording a defeat).
- Domain functions are pure: they take the current state and return the next one. They never call React, the storage or the audio. The only impurity left is the random choice of new mobs and auras (debt item C-06).
- When a rule triggers something visible (sound, loot box, toast), the domain returns an event (`defeated`, `levelRestored`, `leveledUp`, `badges`) and `App` performs it. The domain does not know how the game shows it.
- Each extraction is a separate commit made under the UI characterization tests, which stay unchanged. The new modules get their own unit tests, 100% covered.

## Consequences

- The rules can be tested in milliseconds without rendering, and a new mini-game (trivia) can reuse `resolveHit` instead of copying it.
- `App.jsx` is smaller (1,681 to 1,292 lines) but still owns the wrong answer and death path, and still runs side effects inside state updaters (C-23). Moving the remaining handlers into hooks is the next step.
- Two copies of the knowledge "which game shows which card mob" existed. They are now mappings in the domain modules (`CARD_MOB_FIELDS`); merging them into the mini-game registry belongs to the New game+ work.
