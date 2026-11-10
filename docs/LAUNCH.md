# Launching the project

Log of how the project received from the client (tag `baseline`) was brought up, and what we changed so the next person does not have to repeat it.

## What we received

- A `.tgz` archive containing the sources, `node_modules` excluded, plus macOS metadata files (`._*`) that we dropped.
- No README, no tests, no `.gitignore`. The only documentation is `docs/MICROPHONE_FEATURE.md`.
- `package.json` named `eliott-rpg-game`, version `0.0.0`. `vite` is aliased to `rolldown-vite@7.2.5` through `overrides`.
- A GitHub workflow `build-exe.yml` that builds a Windows portable executable on every push to `main`.

## Steps that worked (Linux, Fedora, Node 22.22, npm 10.9)

1. `npm ci`: installs 505 packages in about 20 s. Deprecation warnings only, no error.
2. `npm run build`: builds `dist/` in under a second (JS bundle 363 kB, 103 kB gzipped).
3. `npm run dev`: the game runs at `http://localhost:5173`.
4. `npm run electron:dev`: builds, then opens the desktop window. No sandbox flag needed on Fedora.
5. `npm run lint`: passes on the original code.

The Windows executable is built by `npm run electron:build` (portable target, x64 only). On Linux, electron-builder needs Wine to produce it, so we rely on the `build-exe.yml` workflow (Windows runner) instead.

## Pitfalls found

- Speech recognition (reading game) relies on `window.webkitSpeechRecognition`: absent in Firefox, so the reading game cannot be played there. Behavior inside Electron: not verified yet.
- `npm ci` downloads the Electron binary (about 100 MB). The CI sets `ELECTRON_SKIP_BINARY_DOWNLOAD=1` since it does not need it.
- `baseline-browser-mapping` and `caniuse-lite` print "data is old" warnings at build time. Harmless.

## What we added to make it simpler

- `scripts/setup.sh` and `scripts/setup.ps1`: check the Node version and install dependencies.
- `.nvmrc` and `engines` in `package.json`: pin the Node version.
- `npm run check`: one command for lint, format, tests and build.
- `README.md`: quick start and command list.
