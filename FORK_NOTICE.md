# Fork non officiel — t3code-muse

Projet **personnel et non affilié** à T3 Tools, Inc. ni au projet amont
[T3 Code](https://github.com/pingdotgg/t3code) (licence MIT © les auteurs amont).

Ce fork adapte T3 Code pour un usage mono-provider :

- **OpenCode est le seul provider/agent** enregistré au runtime
  (Claude Code, Codex, Grok, Antigravity, Kiro, Pi, Muse Code, fx… retirés).
- OpenCode est lancé via un wrapper local (`opencode-muse-t3`) qui démarre
  Tor (exit US) + des relais HTTP locaux et force la config provider vers ces
  relais : les modèles Meta `muse-*` fonctionnent sans erreur `RegionError`,
  les autres modèles/agents restent inchangés.

## Builds desktop (GitHub Actions)

Repo **desktop-only** sous l'identite **3mber Code** : plus aucune app
mobile (`apps/mobile`, `apps/mobile-nitro` et workflows `mobile-*`
supprimes), auto-updater retire (`publish: null` systematique, plus de
dependance electron-updater), telemetrie/relay/Clerk T3 desactives dans
les builds (aucun secret requis).

Le workflow dedie **`.github/workflows/build-desktop-3mber.yml`**
(branche `muse`) produit en parallele, un artefact par plateforme :
Linux x64 AppImage (`ubuntu-24.04`), Windows x64 NSIS non signe,
macOS arm64 DMG non signe (Intel Mac non produit : runners Intel
decommissionnes chez GitHub). Logo definitif integre dans assets/prod/ (mêmes noms de fichiers,
aucune reference de code changee).

Voir aussi `MUSE_T3_INTEGRATION.md` pour l'integration CLI du bypass Muse.
