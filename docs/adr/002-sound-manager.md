# ADR-002: Sound manager without global state

## Status

Proposed (PR #72).

## Context

The sound manager stored the volume and the background music player in
module-level variables, and created audio elements directly. Unit tests could
not get a fresh instance, so every test shared state with the others.

## Decision

Move the state into a factory, `createSoundManager()`. The audio constructor
and the track lists are injected, with defaults. The named exports used by the
game delegate to one default instance, so the callers do not change.

## Consequences

- Module-level mutable variables went from 2 to 0.
- Direct unit tests of the sound manager went from 0 to 32 (24 characterization
  tests, 8 on fresh instances).
- Line coverage of `soundManager.js` went from 98.7 % to 100 %.
