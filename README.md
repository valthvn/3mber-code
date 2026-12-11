# 3mber Code

**A desktop coding-agent workspace for Linux — built on T3 Code, OpenCode-only, with a Tor bridge that makes `muse-*` models work in Europe.**

[![Build Linux](https://github.com/valthvn/3mber-code/actions/workflows/build-desktop-3mber.yml/badge.svg)](https://github.com/valthvn/3mber-code/actions/workflows/build-desktop-3mber.yml)

![3mber Code — new thread](docs/screenshots/hero.png)

3mber Code is a personal fork of [T3 Code](https://github.com/pingdotgg/t3code). It keeps exactly one provider — [OpenCode](https://opencode.ai) — and ships with the **Muse bridge**: a local Tor + relay setup that routes model calls through a US exit node, so Meta `muse-*` models work from regions where the provider otherwise answers `RegionError: This model is not available in your country`.

Everything else that makes T3 Code good is untouched: threads, worktrees, checkpoints, terminals, review UI, and the multi-thread sidebar with one coherent status per session.

## Features

- **OpenCode only** — one provider, no account juggling. The model picker keeps OpenCode Go and OpenCode Zen API visually distinct with `GO` / `API` badges.
- **Muse bridge (optional)** — Tor (US exit) + local relays on `127.0.0.1:8788` (Zen) and `127.0.0.1:8789` (Go), supervised so a dead relay respawns instead of failing with `ECONNREFUSED` until you restart. Without the bridge, OpenCode works normally; only `muse-*` models are region-bound.
- **First-run setup in the existing onboarding page** — install OpenCode, then optionally the Muse bridge. The same install is available later in Settings → About. No bridge → classic OpenCode; bridge installed → model calls go through Tor.
- **Ember-Nyx theme by default** — a dark coal-sky theme (generated ember artwork behind translucent glass panels, glass opacity 40% by default). See [Credits](#credits).
- **Lifecycle tied to the app** — launching from the menu starts Tor + relays; closing the app stops what it started. No permanent background services.
- **Long agent runs stay truthful** — one status per thread (Running with elapsed time, Idle, Interrupted with a Resume action, Failed, Completed). Runs abandoned by a server restart are settled as *Interrupted* on next launch instead of spinning forever.

![3mber Code — empty workspace](docs/screenshots/main.png)

## Prerequisites

- **Linux x86_64** (this fork builds no Windows/macOS/mobile apps)
- Internet on first launch (Tor bootstrap, ~10–30 s)
- Node.js ≥ 18 in `PATH` (the local relays are plain Node — the bridge installer checks this)
- The OpenCode CLI + account are handled at first run (see below)

## Install

### 1. Download the AppImage

Grab `3mber-Code-x86_64.AppImage` from the [continuous release](https://github.com/valthvn/3mber-code/releases/tag/continuous) (rolling build of `muse`, refreshed on every push):

```bash
mkdir -p ~/Applications
mv ~/Downloads/3mber-Code-*-x86_64.AppImage ~/Applications/3mber-Code-x86_64.AppImage
chmod +x ~/Applications/3mber-Code-x86_64.AppImage
```

### 2. First launch: guided setup

Open **3mber Code** from the application menu. The onboarding page offers only OpenCode:

1. **Set up OpenCode** — installs the CLI (official installer) if missing; then run `opencode auth login` in a terminal once.
2. **Muse bridge (optional)** — one click installs Tor + relays + wrappers on this machine.

Skipping the bridge is fine: the app uses classic OpenCode, and you can install the bridge later from **Settings → About → Muse bridge**.

Manual equivalent (same result):

```bash
git clone https://github.com/valthvn/3mber-code.git
cd 3mber-code
bash scripts/muse-bridge/install.sh   # add the AppImage path if non-standard
```

The installer puts its state in `~/.local/share/opencode-tor/` (Tor, relays, config, logs), wrappers and the launcher in `~/.local/bin/`, and a **3mber Code** menu entry. No root needed. Uninstall: `bash scripts/muse-bridge/install.sh --uninstall` (`--purge` removes the data dir too).

### 3. Launch

Use the menu entry (the launcher starts/stops Tor + relays with the app — don't run the AppImage directly). Pick a model in the composer:

- `opencode-go/muse-ember-1.1-free` — badge **GO**
- `opencode/muse-ember-1.1-free` — badge **API**

Quick check in a terminal:

```bash
opencode-muse run --model opencode-go/muse-ember-1.1-free "Reply exactly: MUSE_OK"
# → MUSE_OK
```

## Theme

**Ember-Nyx** is the default theme: a coal-sky background (banked coals, a rising heat ribbon, drifting sparks) generated as artwork and shown through translucent glass panels, with warm washes and glows on rows, cards, composer and controls. On older builds, install it with the `t3` CLI (applies immediately, desktop + browser):

```bash
t3 theme set ember-nyx
```

Back to stock: `t3 theme set t3-chat`, or pick another theme in Settings → Appearance.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `RegionError` on `muse-*` | Bridge missing or Tor off | Install the bridge (onboarding button, Settings → About, or `scripts/muse-bridge/install.sh`), launch via the menu entry |
| `ECONNREFUSED` mid-session | Relay died | Should self-heal now (supervisor respawns it). Check `~/.local/share/opencode-tor/logs/relay-supervisor.log` |
| Model “Unavailable” | Provider not ready (Tor bootstrap) | Wait ~30 s on first launch, then reopen the picker |
| OpenCode provider unavailable | CLI missing / not authenticated | `opencode auth login` |
| Relay not answering (`127.0.0.1:8788`) | Node missing from `PATH` or port busy | `node -v` ≥ 18; logs in `~/.local/share/opencode-tor/logs/` |
| Very slow first message | Tor circuit creation | Normal cold start; check `logs/tor.log` for `Bootstrapped 100%` |
| Gradle/Loom build corrupts between worktrees | Shared `GRADLE_USER_HOME` (default `~/.gradle`) | Give each worktree its own cache: `export GRADLE_USER_HOME="$PWD/.gradle-cache"`. The app warns about this in the worktree setup card |

Useful logs: `~/.local/share/opencode-tor/logs/` (Tor, relays, supervisor) and `~/.3mber/userdata/logs/` (the app).

## Build from source

No local build needed: push to `muse` (or run the workflow manually) and GitHub Actions builds the Linux AppImage on `ubuntu-24.04`, publishes it as a workflow artifact, and updates the [continuous release](https://github.com/valthvn/3mber-code/releases/tag/continuous). The bridge pieces live in `scripts/muse-bridge/`, the theme generator in `scripts/theme/`.

## Limitations

- Linux x86_64 only; **unsigned** AppImage (a CI artifact, not an installer), no auto-updater.
- One provider (OpenCode). Other upstream providers are removed from this fork's runtime and settings.
- The bridge is per-machine setup (script or first-run button); your OpenCode CLI login stays yours to make.
- The bridge deliberately circumvents a provider's geographic restriction by exiting via the US. Make sure your use complies with the provider's terms.
- Gradle/Loom caches stay shared across worktrees by default — the app warns, isolation is via `GRADLE_USER_HOME`.
- Personal fork, no support and no warranty.

## Credits

- Built on [T3 Code](https://github.com/pingdotgg/t3code) by T3 Tools (MIT).
- **Ember-Nyx** theme: inspired by the [Nyx theme](https://github.com/Deepusleepy/t3-nyx-theme) by Deepusleepy (MIT) — same techniques (generated sky artwork, LED grid, translucent glass, washes and glows), repainted as banked coals. Thank you!
- [Tor Project](https://www.torproject.org) and [OpenCode](https://opencode.ai).

## License

MIT — see [LICENSE](./LICENSE). “T3 Code” and its logo are trademarks of their respective owners; 3mber Code is not affiliated with T3 Tools. See [FORK_NOTICE.md](./FORK_NOTICE.md).
