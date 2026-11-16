# C01. Freeze the game with characterization tests driven through the UI

Status: Accepted

## Context

The project came with no tests. Most of the logic lives inside `App.jsx` event handlers and React state, so it cannot be called from a test without rendering the component. The game reads `Math.random`, the clock, plays sounds and listens to the microphone. We need a safety net before any refactoring.

## Decision

- Vitest with jsdom and Testing Library: same toolchain as Vite, no separate bundler config, fast enough to run on every save.
- Characterization tests assert what the game does today, including suspected bugs, marked with a `Current behavior, suspected bug` comment.
- The flows are driven through the UI like a player would (click `Calculate!`, type the answer) and the result is read from `localStorage`, which is the observable output of the game.
- Non-determinism is frozen in the test, not in the code: `vi.spyOn(Math, 'random')`, fake `Date` and timers, a stubbed `HTMLMediaElement.play`.
- Golden master snapshots for large outputs (a full fresh save), explicit assertions for the rules (damage, XP, level, badges).

## Consequences

- Refactorings of `App.jsx` can be checked without changing the tests: if a characterization test changes, it is a behavior change and the commit says why.
- Tests are coupled to the visible UI text (button names) and to the save format. Both are public contracts anyway.
- Rendering the whole `App` makes each test slower (about 300 ms). Pure domain tests will replace part of them once the rules are extracted.
