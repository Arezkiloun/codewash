#!/usr/bin/env bash
# Install everything needed to run, test and build the game (Linux, macOS, WSL).
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1; then
    echo "Node.js is missing. Install Node 22 (https://nodejs.org or nvm) and run this script again." >&2
    exit 1
fi

major="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$major" -lt 20 ]; then
    echo "Node $(node -v) is too old, version 20 or newer is required (22 recommended, see .nvmrc)." >&2
    exit 1
fi

npm ci --no-audit --no-fund

echo
echo "Ready. Next steps:"
echo "  npm run dev           # play in the browser (http://localhost:5173)"
echo "  npm run electron:dev  # play in the desktop window"
echo "  npm run check         # lint, format, tests with coverage, build"
