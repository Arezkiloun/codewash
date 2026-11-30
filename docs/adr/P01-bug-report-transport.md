# P01. Bug report transport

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
- The URL lives in `.env.local`, which is git-ignored, for local builds. The
  Windows build reads it from the GitHub secret `BUG_REPORT_URL`
  (`.github/workflows/build-exe.yml`). It is never in the repository.
- The report is sent as multipart: a short summary in `content`, the report and
  the save as attached JSON files.
- If the request is sent from the page, `https://discord.com` is added to
  `connect-src` in the CSP.

## Consequences

- `VITE_` variables are embedded in the bundle at build time. Anyone who has
  the exe can read the URL, post to the channel or delete the webhook. Keeping
  it out of the repository protects it from the source code, not from someone
  who inspects the build. Accepted risk for this school project; the soutenance
  should say so. If the URL leaks: regenerate the webhook in Discord, then
  update the `BUG_REPORT_URL` secret.
- A missing or wrong URL does not lose the report: the download fallback
  covers it.
- The reception test (#42) must not call the real webhook. It checks the
  request against a fake endpoint.
