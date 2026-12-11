#!/usr/bin/env bash
# Installs the Muse bridge for 3mber Code on this machine:
# Tor (US exit) + local zen/go relays + OpenCode wrappers + launcher
# (starts/stops Tor with the app) + menu shortcut.
#
# Usage:
#   bash scripts/muse-bridge/install.sh [path-to-AppImage]
#   bash scripts/muse-bridge/install.sh --uninstall [--purge]
#
# Prerequisites: Linux x86_64/arm64, Node.js >= 18 in PATH, ss/curl/tar,
# OpenCode CLI installed and authenticated (see README, Installation).
# Environment overrides:
#   T3_TOR_BUNDLE_VERSION / T3_TOR_BUNDLE_SHA256  pin a different Tor bundle
#   T3_TOR_REFRESH=1                              re-download the Tor bundle
#
# Note on choice of exit country: the bridge exists because Meta model
# availability is region-gated; ExitNodes {us} is the requirement, not a
# privacy feature. See README "Limitations".
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
BASE="$HOME/.local/share/opencode-tor"
BIN="$HOME/.local/bin"
APPS_DIR="$HOME/.local/share/applications"
ICONS_DIR="$HOME/.local/share/icons/hicolor"
ARCH_RAW="$(uname -m)"
case "$ARCH_RAW" in
  x86_64) BUNDLE_ARCH="x86_64" ;;
  aarch64|arm64) BUNDLE_ARCH="aarch64" ;;
  *) BUNDLE_ARCH="" ;;
esac

# Pinned Tor expert bundle (Tor Browser release). SHA-256 verified after
# download. To bump: download the new tarball from
# https://archive.torproject.org/tor-package-archive/torbrowser/<version>/
# alongside its .asc signature, then update both values below.
TOR_BUNDLE_VERSION="${T3_TOR_BUNDLE_VERSION:-16.0.4}"
case "$BUNDLE_ARCH" in
  x86_64) TOR_BUNDLE_SHA256_PIN="a5ac5838df392c793e98170ff86b4de01d85e9ac11a6471e5c8b6b60c83fc6c7" ;;
  aarch64) TOR_BUNDLE_SHA256_PIN="e0d3c391e5e94a9052e2a88c3d37548923b6f4a1b6011645d399a0ee7932ce98" ;;
  *) TOR_BUNDLE_SHA256_PIN="" ;;
esac
TOR_BUNDLE_SHA256="${T3_TOR_BUNDLE_SHA256:-$TOR_BUNDLE_SHA256_PIN}"

# --- Uninstall ------------------------------------------------------------
if [ "${1:-}" = "--uninstall" ]; then
  echo "== Uninstalling the Muse bridge =="
  rm -f "$BIN/opencode-muse" "$BIN/opencode-muse-t3" "$BIN/3mber-code-launch"
  rm -f "$APPS_DIR/app.threember.code.desktop"
  rm -f "$ICONS_DIR/512x512/apps/app.threember.code.png"
  for s in 256 128 64 48 32 16; do
    rm -f "$ICONS_DIR/${s}x${s}/apps/app.threember.code.png"
  done
  echo "Removed wrappers, launcher, menu shortcut and icons."
  if [ "${2:-}" = "--purge" ]; then
    rm -rf "$BASE"
    echo "Purged $BASE (Tor data, relays, logs)."
  else
    echo "Kept $BASE (run again with --uninstall --purge to remove it)."
  fi
  echo "Note: stop Tor/relays first if they are running (close the app)."
  exit 0
fi

APPIMAGE="${1:-$HOME/Applications/3mber-Code-x86_64.AppImage}"

echo "== Muse bridge for 3mber Code =="
echo "Base   : $BASE"
echo "App    : $APPIMAGE"
echo "Arch   : $ARCH_RAW"

# --- Preflight --------------------------------------------------------------
fail=0
for tool in curl tar sha256sum ss; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "MISSING $tool: install it via your package manager (package names vary)." >&2
    fail=1
  fi
done
NODE_BIN="$(command -v node || true)"
if [ -z "$NODE_BIN" ]; then
  echo "MISSING node: the relays need Node.js >= 18 in PATH." >&2
  fail=1
else
  NODE_MAJOR="$(node -v | sed -E 's/^v?([0-9]+).*/\1/')"
  if [ "$NODE_MAJOR" -lt 18 ] 2>/dev/null; then
    echo "MISSING node >= 18 (found $(node -v)): upgrade Node.js." >&2
    fail=1
  fi
fi
if [ "$fail" = 1 ]; then
  echo "Fix the prerequisites above, then re-run this script." >&2
  exit 1
fi
for port in 9050 8788 8789; do
  if ss -tlnH "sport = :$port" 2>/dev/null | grep -q .; then
    echo "WARN port $port is already in use; it will be adopted as-is. If it is not Tor/relay, free it first."
  fi
done

mkdir -p "$BASE/tor" "$BASE/data" "$BASE/data-dir" "$BASE/logs" "$BIN"

# --- 1) Tor binary ----------------------------------------------------------
GEOIP_OK=0
download_bundle() {
  if [ -z "$BUNDLE_ARCH" ]; then
    echo "ERROR: no Tor expert bundle for architecture $ARCH_RAW." >&2
    echo "Install the distro 'tor' package instead, then re-run this script." >&2
    exit 1
  fi
  local file="tor-expert-bundle-linux-${BUNDLE_ARCH}-${TOR_BUNDLE_VERSION}.tar.gz"
  local url="https://archive.torproject.org/tor-package-archive/torbrowser/${TOR_BUNDLE_VERSION}/${file}"
  echo "Downloading Tor expert bundle ${TOR_BUNDLE_VERSION} (${BUNDLE_ARCH})..."
  local tmp
  tmp="$(mktemp -d)"
  curl -fsSL -o "$tmp/$file" "$url"
  if [ -n "$TOR_BUNDLE_SHA256" ]; then
    echo "${TOR_BUNDLE_SHA256}  $tmp/$file" | sha256sum -c - >/dev/null || {
      echo "ERROR: SHA-256 mismatch for $file - refusing to install." >&2
      rm -rf "$tmp"
      exit 1
    }
    echo "SHA-256 verified."
  else
    echo "WARN no pinned SHA-256 for this bundle version - integrity rests on TLS alone." >&2
  fi
  tar -xz -C "$tmp" -f "$tmp/$file"
  cp "$tmp/tor/tor" "$BASE/tor/tor"
  find "$tmp/tor" -maxdepth 1 -name '*.so*' -exec cp {} "$BASE/tor/" \; 2>/dev/null || true
  [ -f "$tmp/data/geoip" ] && cp "$tmp/data/geoip" "$BASE/data/geoip"
  [ -f "$tmp/data/geoip6" ] && cp "$tmp/data/geoip6" "$BASE/data/geoip6"
  rm -rf "$tmp"
  chmod +x "$BASE/tor/tor" 2>/dev/null || true
  LD_LIBRARY_PATH="$BASE/tor" "$BASE/tor/tor" --version 2>/dev/null | head -1 || true
}

if [ "${T3_TOR_REFRESH:-}" = "1" ]; then
  echo "T3_TOR_REFRESH=1: re-downloading the Tor bundle."
  download_bundle
elif [ -x "$BASE/tor/tor" ]; then
  echo "Tor already present: $BASE/tor/tor"
  LD_LIBRARY_PATH="$BASE/tor" "$BASE/tor/tor" --version 2>/dev/null | head -1 || true
elif command -v tor >/dev/null 2>&1; then
  ln -sf "$(command -v tor)" "$BASE/tor/tor"
  for f in geoip geoip6; do
    [ -f "/usr/share/tor/$f" ] && ln -sf "/usr/share/tor/$f" "$BASE/data/$f"
  done
  echo "System Tor linked: $(command -v tor)"
else
  download_bundle
fi
[ -f "$BASE/data/geoip" ] && [ -f "$BASE/data/geoip6" ] && GEOIP_OK=1

# --- 2) Tor + relay config ----------------------------------------------------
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
cp "$SCRIPT_DIR/relay-supervisor" "$BASE/relay-supervisor"
chmod +x "$BASE/relay-supervisor"
echo "Tor config + relays written (8788 zen, 8789 go, SOCKS 9050)."

# --- 3) Wrappers + launcher (canonical files next to this script) ------------
for f in opencode-muse opencode-muse-t3 3mber-code-launch; do
  install -m 0755 "$SCRIPT_DIR/$f" "$BIN/$f"
done
echo "Installed: $BIN/opencode-muse, $BIN/opencode-muse-t3, $BIN/3mber-code-launch"

# --- 4) Menu shortcut + icons -------------------------------------------------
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
  EXEC_LINE="env THREEMBER_APPIMAGE=$APPIMAGE $BIN/3mber-code-launch"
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
echo "Menu shortcut installed: $APPS_DIR/app.threember.code.desktop"

# --- 5) Checks ------------------------------------------------------------------
echo
echo "== Checks =="
command -v opencode >/dev/null 2>&1 \
  && echo "OK  opencode CLI found ($(command -v opencode))" \
  || echo "MISSING opencode CLI: install it (curl -fsSL https://opencode.ai/install | bash) then 'opencode auth login'."
echo "OK  node found ($(node -v)) - required by the relays"
[ -x "$APPIMAGE" ] \
  && echo "OK  AppImage executable: $APPIMAGE" \
  || echo "WARN AppImage not found at $APPIMAGE - place it there (or re-run with its path)."

echo
echo "Bridge installed. Launch '3mber Code' from the application menu."
echo "Quick bypass test: opencode-muse run --model opencode-go/muse-ember-1.1-free \"Reply exactly: MUSE_OK\""
