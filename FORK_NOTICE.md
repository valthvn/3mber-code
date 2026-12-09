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

## Build desktop Linux (GitHub Actions)

Le workflow amont `release.yml` est réservé au repo officiel, donc ce fork
utilise un workflow dédié : **`.github/workflows/build-desktop-linux-muse.yml`**
(branche `muse`) → job `ubuntu-latest` qui produit l'AppImage Linux x64
en artefact téléchargeable depuis l'onglet _Actions_ du run.

Voir aussi `MUSE_T3_INTEGRATION.md` pour l'intégration CLI du bypass Muse.
