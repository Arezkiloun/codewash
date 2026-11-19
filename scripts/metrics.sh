#!/usr/bin/env bash
# Usage : scripts/metrics.sh <dossier-src> <nom-du-rapport>
set -euo pipefail

SRC="${1:?usage: metrics.sh <dossier-src> <nom-du-rapport>}"
NAME="${2:?usage: metrics.sh <dossier-src> <nom-du-rapport>}"
OUT="reports/$NAME"
mkdir -p "$OUT"

# Taille : lignes par fichier (JS, JSX, CSS)
find "$SRC" -type f \( -name '*.js' -o -name '*.jsx' -o -name '*.css' \) \
  -exec wc -l {} + | sort -n > "$OUT/size.txt"

# Duplication
npx --yes jscpd "$SRC" --reporters console,json --output "$OUT/duplication" --silent
npx --yes jscpd "$SRC" --ignore "**/*.test.*" --reporters console,json --output "$OUT/duplication-prod" --silent

# Graphe de dépendances (cycles et imports)
npx --yes eslint "$SRC" -f json --rule 'complexity: [warn, 10]' > "$OUT/complexity.json" || true
npx --yes madge --extensions js,jsx --json "$SRC" > "$OUT/deps.json" || true

echo "Rapport écrit dans $OUT"
