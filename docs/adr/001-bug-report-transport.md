# ADR-001: Bug report transport

## Status

Accepted (validated with Théo, 24/11).

## Context

Players can report a bug from the game. The report (text, save state, optional
screenshot) must reach the team without a server of our own. A Discord webhook
can receive it, but the webhook URL is a secret: anyone who has it can post to
the channel. It must not be committed to the repository.

The app is built with Vite, and the CSP in `index.html` restricts which hosts
the page may contact.

## Decision

- The report is sent with an HTTP request to the URL in `VITE_BUG_REPORT_URL`.
- If the variable is missing or the request fails, the report is downloaded as
  a file, so the player can send it manually.
- The URL lives in `.env.local`, which is git-ignored. It is shared privately,
  never in the repository.
- If the request is sent from the page, `https://discord.com` is added to
  `connect-src` in the CSP.

## Consequences

- `VITE_` variables are embedded in the bundle at build time. The URL can be
  read from the built app. Keeping it out of the repository protects it from
  the source code, not from someone who inspects the build. The soutenance
  should say so.
- A missing or wrong URL does not lose the report: the download fallback
  covers it.
- The reception test (#42) must not call the real webhook. It checks the
  request against a fake endpoint.
