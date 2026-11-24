# ADR-003: Electron window security

## Status

Proposed (branch `fix/P-03-preload-csp`, CSP not merged yet).

## Context

Electron's secure defaults must be set explicitly. The game window must not be
able to open arbitrary URLs, and the page must not reach Node or Electron APIs.

## Decision

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- The preload script exposes a single object through `contextBridge`:
  `gameApp`, with `platform`. Nothing else.
- Navigation away from the app is prevented, and `window.open` is denied.
- A Content-Security-Policy in `index.html` adds a second layer.

## Consequences

- The renderer has no direct access to Node or Electron APIs.
- A future native feature needs an explicit method on the bridge, which keeps
  the surface small and reviewable.
- The CSP adds `https://discord.com` to `connect-src` only if the bug report is
  sent from the page (see ADR-001).
