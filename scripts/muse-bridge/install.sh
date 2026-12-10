#!/usr/bin/env bash
# Installe le bridge Muse pour 3mber Code sur cette machine :
# Tor (exit US) + relais locaux zen/go + wrappers OpenCode + lanceur
# (démarre/arrête Tor avec l'app) + raccourci de menu.
#
# Usage : bash scripts/muse-bridge/install.sh [chemin-vers-lAppImage]
# Prérequis : Linux x86_64, Node.js >= 18 dans le PATH, OpenCode CLI
# installé et authentifié (voir README, section Installation).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
BASE="$HOME/.local/share/opencode-tor"
BIN="$HOME/.local/bin"
APPIMAGE="${1:-$HOME/Applications/3mber-Code-x86_64.AppImage}"
ARCH="$(uname -m)"

mkdir -p "$BASE/tor" "$BASE/data" "$BASE/data-dir" "$BASE/logs" "$BIN"

echo "== Bridge Muse 3mber Code =="
echo "Base   : $BASE"
echo "App    : $APPIMAGE"
echo "Arch   : $ARCH"

# --- 1) Binaire Tor -------------------------------------------------------
GEOIP_OK=0
if [ -x "$BASE/tor/tor" ]; then
  echo "Tor déjà présent : $BASE/tor/tor"
elif command -v tor >/dev/null 2>&1; then
  ln -sf "$(command -v tor)" "$BASE/tor/tor"
  for f in geoip geoip6; do
    [ -f "/usr/share/tor/$f" ] && ln -sf "/usr/share/tor/$f" "$BASE/data/$f"
  done
  echo "Tor système lié : $(command -v tor)"
else
  echo "Téléchargement du bundle Tor officiel (expert bundle)..."
  LISTING="$(curl -fsSL https://archive.torproject.org/tor-package-archive/ \
    | grep -oE "tor-expert-bundle-linux-${ARCH}-[0-9][0-9.]*\.tar\.gz" \
    | sort -Vu | tail -1 || true)"
  if [ -z "$LISTING" ]; then
    echo "ERREUR : bundle Tor introuvable pour ${ARCH}." >&2
    echo "Installe Tor via ton gestionnaire de paquets (pac/man/apt/dnf : paquet « tor ») puis relance ce script." >&2
    exit 1
  fi
  TMP="$(mktemp -d)"
  curl -fsSL "https://archive.torproject.org/tor-package-archive/$LISTING" \
    | tar -xz -C "$TMP"
  TOR_DIR="$(find "$TMP" -maxdepth 2 -type d -name tor | head -1)"
  cp "$TOR_DIR/tor" "$BASE/tor/tor"
  find "$TOR_DIR" -maxdepth 1 -name '*.so*' -exec cp {} "$BASE/tor/" \; 2>/dev/null || true
  [ -f "$TOR_DIR/geoip" ] && cp "$TOR_DIR/geoip" "$BASE/data/geoip"
  [ -f "$TOR_DIR/geoip6" ] && cp "$TOR_DIR/geoip6" "$BASE/data/geoip6"
  rm -rf "$TMP"
  echo "Tor installé depuis $LISTING"
fi
[ -f "$BASE/data/geoip" ] && [ -f "$BASE/data/geoip6" ] && GEOIP_OK=1

# --- 2) Config Tor + relais ----------------------------------------------
{
  echo "SocksPort 127.0.0.1:9050"
  echo "DataDirectory $BASE/data-dir"
  if [ "$GEOIP_OK" = 1 ]; then
    echo "GeoIPFile $BASE/data/geoip"
    echo "GeoIPv6File $BASE/data/geoip6"
  fi
  echo "ExitNodes {us}"
  echo "StrictNodes 1"
  echo "MaxCircuitDirtiness 300"
  echo "ClientOnly 1"
  echo "Log notice file $BASE/logs/tor.log"
} > "$BASE/torrc"

cat > "$BASE/tor.json" <<'JSON'
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "opencode": { "options": { "baseURL": "http://127.0.0.1:8788" } },
    "opencode-go": { "options": { "baseURL": "http://127.0.0.1:8789" } }
  }
}
JSON

cp "$SCRIPT_DIR/relay.js" "$BASE/relay.js"
echo "Config Tor + relais écrits (8788 zen, 8789 go, SOCKS 9050)."

# --- 3) Wrappers OpenCode --------------------------------------------------
cat > "$BIN/opencode-muse" <<'EOS'
#!/usr/bin/env bash
# OpenCode CLI via Tor (exit US) + relais locaux. Usage: opencode-muse [args...]
set -euo pipefail
BASE="$HOME/.local/share/opencode-tor"
mkdir -p "$BASE/logs"
have_port() { (exec 3<>"/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1; }
if ! have_port 9050; then
  : > "$BASE/logs/tor.log"
  LD_LIBRARY_PATH="$BASE/tor" setsid "$BASE/tor/tor" -f "$BASE/torrc" \
    >"$BASE/logs/tor.stdout" 2>&1 < /dev/null &
fi
for _ in $(seq 1 120); do
  grep -q "Bootstrapped 100" "$BASE/logs/tor.log" 2>/dev/null && break
  sleep 0.5
done
if ! have_port 8788; then
  UPSTREAM_PREFIX=/zen/v1 LISTEN_PORT=8788 \
    setsid node "$BASE/relay.js" >"$BASE/logs/relay-zen.log" 2>&1 < /dev/null &
fi
if ! have_port 8789; then
  UPSTREAM_PREFIX=/zen/go/v1 LISTEN_PORT=8789 \
    setsid node "$BASE/relay.js" >"$BASE/logs/relay-go.log" 2>&1 < /dev/null &
fi
for _ in $(seq 1 60); do
  have_port 8788 && have_port 8789 && break
  sleep 0.25
done
export OPENCODE_CONFIG="$BASE/tor.json"
exec opencode --standalone "$@"
EOS

cat > "$BIN/opencode-muse-t3" <<'EOS'
#!/usr/bin/env bash
# Wrapper OpenCode pour 3mber Code : démarre Tor + relais si besoin,
# force la config vers les relais, exec opencode (forme "serve" incluse).
set -euo pipefail
BASE="$HOME/.local/share/opencode-tor"
mkdir -p "$BASE/logs"
have_port() { (exec 3<>"/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1; }
if ! have_port 9050; then
  : > "$BASE/logs/tor.log"
  LD_LIBRARY_PATH="$BASE/tor" setsid "$BASE/tor/tor" -f "$BASE/torrc" \
    >"$BASE/logs/tor.stdout" 2>&1 < /dev/null &
fi
if ! have_port 8788; then
  UPSTREAM_PREFIX=/zen/v1 LISTEN_PORT=8788 \
    setsid node "$BASE/relay.js" >"$BASE/logs/relay-zen.log" 2>&1 < /dev/null &
fi
if ! have_port 8789; then
  UPSTREAM_PREFIX=/zen/go/v1 LISTEN_PORT=8789 \
    setsid node "$BASE/relay.js" >"$BASE/logs/relay-go.log" 2>&1 < /dev/null &
fi
NEED_SERVE=0
for arg in "$@"; do [ "$arg" = "serve" ] && NEED_SERVE=1; done
if [ "$NEED_SERVE" = "1" ]; then
  for _ in $(seq 1 180); do
    grep -q "Bootstrapped 100" "$BASE/logs/tor.log" 2>/dev/null && break
    sleep 0.5
  done
  for _ in $(seq 1 80); do
    have_port 8788 && have_port 8789 && break
    sleep 0.25
  done
fi
export OPENCODE_CONFIG="$BASE/tor.json"
export OPENCODE_CONFIG_CONTENT="$(cat "$BASE/tor.json")"
OPENCODE_BIN="${OPENCODE_BIN:-$(command -v opencode || echo "$HOME/.opencode/bin/opencode")}"
exec "$OPENCODE_BIN" "$@"
EOS
chmod +x "$BIN/opencode-muse" "$BIN/opencode-muse-t3"
echo "Wrappers installés : $BIN/opencode-muse{,-t3}"

# --- 4) Lanceur (Tor démarre/s'arrête avec l'app) --------------------------
cat > "$BIN/3mber-code-launch" <<'EOS'
#!/usr/bin/env bash
# Lance 3mber Code et démarre Tor + relais Muse ; les arrête à la fermeture.
# Si Tor/relais tournent déjà (lancés autrement), n'y touche pas à la sortie.
set -uo pipefail
BASE="$HOME/.local/share/opencode-tor"
APPIMAGE="${3MBER_APPIMAGE:-$HOME/Applications/3mber-Code-x86_64.AppImage}"
NODE_BIN="$(command -v node || echo "$HOME/.local/share/vite-plus/js_runtime/node/26.15.0/bin/node")"
mkdir -p "$BASE/logs"
have_port() { (exec 3<>"/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1; }
port_pid() { ss -tlnpH "sport = :$1" 2>/dev/null | grep -oP 'pid=\K[0-9]+' | head -1; }
STARTED=0; TOR_PID=""; ZEN_PID=""; GO_PID=""; APP_PID=""; APP_MOUNT=""; CLEANED=0
# Electron's backend detaches into its own session; the AppImage mount path is
# the only identity every app process shares, so clean up by that path.
kill_app_mount() {
  [ -n "$APP_MOUNT" ] || return 0
  local sig="$1" d pid exe
  for d in /proc/[0-9]*; do
    pid="${d#/proc/}"
    [ "$pid" = "$$" ] && continue
    exe="$(readlink "$d/exe" 2>/dev/null)" || continue
    case "$exe" in "$APP_MOUNT"/*) kill "-$sig" "$pid" 2>/dev/null || true ;; esac
  done
}
cleanup() {
  [ "$CLEANED" = 1 ] && return 0; CLEANED=1
  kill_app_mount TERM
  if [ -n "$APP_PID" ]; then
    kill -TERM -- "-$APP_PID" 2>/dev/null || kill -TERM "$APP_PID" 2>/dev/null || true
  fi
  sleep 1
  kill_app_mount KILL
  if [ -n "$APP_PID" ]; then
    kill -KILL -- "-$APP_PID" 2>/dev/null || true
  fi
  if [ "$STARTED" = 1 ]; then
    for pid in "$GO_PID" "$ZEN_PID" "$TOR_PID"; do
      [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
    done
  fi
}
trap cleanup EXIT
trap 'cleanup; exit 143' TERM
trap 'cleanup; exit 130' INT
if ! have_port 9050; then
  : > "$BASE/logs/tor.log"
  LD_LIBRARY_PATH="$BASE/tor" setsid "$BASE/tor/tor" -f "$BASE/torrc" \
    >"$BASE/logs/tor.stdout" 2>&1 < /dev/null &
  STARTED=1
  for _ in $(seq 1 40); do have_port 9050 && break; sleep 0.25; done
  TOR_PID="$(port_pid 9050)"
fi
if ! have_port 8788; then
  UPSTREAM_PREFIX=/zen/v1 LISTEN_PORT=8788 \
    setsid "$NODE_BIN" "$BASE/relay.js" >"$BASE/logs/relay-zen.log" 2>&1 < /dev/null &
  STARTED=1
fi
if ! have_port 8789; then
  UPSTREAM_PREFIX=/zen/go/v1 LISTEN_PORT=8789 \
    setsid "$NODE_BIN" "$BASE/relay.js" >"$BASE/logs/relay-go.log" 2>&1 < /dev/null &
  STARTED=1
fi
for _ in $(seq 1 60); do have_port 8788 && have_port 8789 && break; sleep 0.25; done
[ -z "$TOR_PID" ] && TOR_PID="$(port_pid 9050)"
[ -z "$ZEN_PID" ] && ZEN_PID="$(port_pid 8788)"
[ -z "$GO_PID" ] && GO_PID="$(port_pid 8789)"
if [ -n "$TOR_PID" ]; then
  for _ in $(seq 1 120); do
    grep -q "Bootstrapped 100" "$BASE/logs/tor.log" 2>/dev/null && break
    sleep 0.5
  done
fi
MOUNTS_BEFORE="$(ls -d /tmp/.mount_3mber-* 2>/dev/null || true)"
setsid "$APPIMAGE" "$@" &
APP_PID=$!
for _ in $(seq 1 40); do
  for m in $(ls -d /tmp/.mount_3mber-* 2>/dev/null); do
    case " $MOUNTS_BEFORE " in
      *" $m "*) ;;
      *) APP_MOUNT="$m"; break 2 ;;
    esac
  done
  sleep 0.25
done
wait "$APP_PID"
CODE=$?
exit "$CODE"
EOS
chmod +x "$BIN/3mber-code-launch"
echo "Lanceur installé : $BIN/3mber-code-launch"

# --- 5) Raccourci de menu + icônes -----------------------------------------
APPS_DIR="$HOME/.local/share/applications"
ICONS_DIR="$HOME/.local/share/icons/hicolor"
mkdir -p "$APPS_DIR" "$ICONS_DIR/512x512/apps"
SRC_ICON="$REPO_ROOT/assets/prod/t3-black-web-icon-512x512.png"
if [ -f "$SRC_ICON" ]; then
  cp "$SRC_ICON" "$ICONS_DIR/512x512/apps/app.threember.code.png"
  if command -v convert >/dev/null 2>&1; then
    for s in 256 128 64 48 32 16; do
      mkdir -p "$ICONS_DIR/${s}x${s}/apps"
      convert "$SRC_ICON" -resize "${s}x${s}" "$ICONS_DIR/${s}x${s}/apps/app.threember.code.png" 2>/dev/null || true
    done
  fi
fi
if [ "$APPIMAGE" = "$HOME/Applications/3mber-Code-x86_64.AppImage" ]; then
  EXEC_LINE="$BIN/3mber-code-launch"
else
  EXEC_LINE="env 3MBER_APPIMAGE=$APPIMAGE $BIN/3mber-code-launch"
fi
cat > "$APPS_DIR/app.threember.code.desktop" <<EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=3mber Code
Comment=3mber Code (desktop Linux, OpenCode + Muse via Tor)
Exec=$EXEC_LINE --no-sandbox %U
Icon=app.threember.code
Terminal=false
Categories=Development;IDE;
StartupWMClass=app.threember.code
EOF
update-desktop-database "$APPS_DIR" 2>/dev/null || true
echo "Raccourci installé : $APPS_DIR/app.threember.code.desktop"

# --- 6) Vérifications sujets ----------------------------------------------
echo
echo "== Vérifications =="
command -v opencode >/dev/null 2>&1 \
  && echo "OK  opencode CLI trouvé ($(command -v opencode))" \
  || echo "MANQUANT opencode CLI : installe-le (curl -fsSL https://opencode.ai/install | bash) puis « opencode auth login »."
command -v node >/dev/null 2>&1 \
  && echo "OK  node trouvé ($(node -v)) — requis par les relais" \
  || echo "MANQUANT node (>= 18) : installe Node.js via ton gestionnaire de paquets, les relais en ont besoin."
[ -x "$APPIMAGE" ] \
  && echo "OK  AppImage exécutable : $APPIMAGE" \
  || echo "ATTENTION AppImage introuvable à $APPIMAGE — place-la là (ou relance le script avec son chemin)."

echo
echo "Bridge installé. Lance « 3mber Code » depuis le menu des applications."
echo "Test rapide du bypass : opencode-muse run --model opencode-go/muse-ember-1.1-free « Réponds MUSE_OK »"
