# C02. One storage module for every saved value

Status: Accepted

## Context

`App.jsx` and `PhantomEvent.jsx` called `localStorage` directly in 29 places with string keys, and the fallback to the legacy `heroSkills_v23` save was copied 4 times. The save format is what keeps the children's progress: breaking it loses their game. The bug report feature also needs to collect the game files.

## Decision

- `src/infra/storage.js` is the only module allowed to touch `localStorage`. It lists every key in `STORAGE_KEYS`.
- The keys and formats are kept exactly as they were: no migration needed, existing saves keep working.
- `createStorage(backend)` takes the backend as a parameter so tests can use an in-memory map. The app uses the `storage` instance bound to `localStorage`.
- `exportSave()` returns every game value, JSON decoded, with a format version. It is the contract used by the bug report (platform zone).
- `src/infra/clock.js` follows the same pattern for the current time.

## Consequences

- Changing a key or the save format now happens in one file and needs a migration plus a test.
- Components still parse the JSON themselves. Validation and versioning of the save content is the next step (debt item C-03).
