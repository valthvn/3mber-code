<p align="center">
  <img src="./assets/prod/t3-black-web-icon-192x192.png" width="80" height="80" alt="3mber Code logo" />
</p>

<h1 align="center">3mber Code</h1>

<p align="center">Interface desktop Linux pour agents de code, avec OpenCode comme seul provider.</p>

3mber Code est un fork personnel et non officiel de [T3 Code](https://github.com/pingdotgg/t3code), adapté à un usage mono-provider sur Linux. Le code source reste sous licence MIT ; les marques, noms et logos T3 sont exclus de cette licence — voir [FORK_NOTICE.md](./FORK_NOTICE.md).

## Provider

OpenCode est le seul provider/agent enregistré au runtime. Les modèles Muse (`muse-*`) passent par le bypass local Tor + relais HTTP décrit dans [MUSE_T3_INTEGRATION.md](./MUSE_T3_INTEGRATION.md) : le wrapper local force la configuration OpenCode vers ces relais, ce qui évite les erreurs de région sur ces modèles.

## Installation (Linux)

3mber Code est un build desktop Linux uniquement (AppImage x64), sans auto-updater.

Téléchargez l'artefact `3mber-code-linux-x64-appimage` depuis un run réussi du workflow [`build-desktop-3mber.yml`](https://github.com/valthvn/t3code-muse/actions/workflows/build-desktop-3mber.yml) (onglet « Artifacts » du run), puis :

```bash
chmod +x 3mber-Code-x86_64.AppImage
./3mber-Code-x86_64.AppImage --no-sandbox
```

## Build

Le build se déclenche sur push de la branche `muse`, ou manuellement via `workflow_dispatch` dans l'onglet Actions. En local :

```bash
vp run dist:desktop:linux
```

## Licence

Code source sous [licence MIT](./LICENSE). Ce projet n'est ni affilié à, ni approuvé par T3 Tools, Inc. — voir [FORK_NOTICE.md](./FORK_NOTICE.md).
