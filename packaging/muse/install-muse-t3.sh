#!/usr/bin/env bash
# Installe le wrapper opencode-muse-t3 pour T3 Code.
# Ne touche pas au setup CLI existant (~/.local/bin/opencode-muse ni
# ~/.local/share/opencode-tor). Idempotent.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASE="${OPENCODE_TOR_HOME:-$HOME/.local/share/opencode-tor}"
DEST="$HOME/.local/bin/opencode-muse-t3"

mkdir -p "$HOME/.local/bin"

missing=0
for f in "$BASE/tor/tor" "$BASE/torrc" "$BASE/relay.js" "$BASE/tor.json"; do
  if [ ! -e "$f" ]; then
    echo "MANQUANT: $f" >&2
    missing=1
  fi
done
if ! command -v node >/dev/null 2>&1; then
  echo "MANQUANT: node dans PATH (le relais en a besoin)" >&2
  missing=1
fi
if ! command -v opencode >/dev/null 2>&1 && [ ! -x "$HOME/.opencode/bin/opencode" ]; then
  echo "MANQUANT: binaire opencode" >&2
  missing=1
fi
if [ "$missing" = "1" ]; then
  echo "Prerequis manquants; le wrapper est copie quand meme mais ne pourra pas demarrer." >&2
fi

install -m 0755 "$HERE/opencode-muse-t3" "$DEST"
echo "Installe: $DEST"
echo "Test rapide: $DEST --version"
