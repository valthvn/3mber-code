<p align="center">
  <img src="./assets/prod/t3-black-web-icon-192x192.png" width="96" height="96" alt="Logo 3mber Code" />
</p>

<h1 align="center">3mber Code</h1>

<p align="center">L'interface desktop Linux pour les agents de code — OpenCode uniquement,<br/>modèles Meta Muse via un relais Tor local.</p>

<p align="center">
  <a href="https://github.com/valthvn/t3code-muse/actions/workflows/build-desktop-3mber.yml"><img src="https://github.com/valthvn/t3code-muse/actions/workflows/build-desktop-3mber.yml/badge.svg" alt="Build Linux" /></a>
</p>

> **Fork personnel et non officiel** de [T3 Code](https://github.com/pingdotgg/t3code), réduit au desktop Linux. Le code source est sous licence MIT ; les marques et logos T3 Code restent la propriété de leurs auteurs. Voir [FORK_NOTICE.md](./FORK_NOTICE.md).

## C'est quoi ?

3mber Code reprend l'interface de T3 Code (threads, git/worktrees, aperçus, terminaux) avec un seul provider : **OpenCode** (`opencode` Zen API et `opencode-go`).

Le problème résolu : les modèles Meta `muse-*` (dont `muse-ember-1.1-free`) renvoient une `RegionError` depuis l'Europe. Le bridge intégré route donc le trafic modèles via **Tor (sortie US vérifiée)** et deux relais locaux, sans compte ni root :

```
3mber Code ──► opencode serve (wrapper)
                    │
                    ▼ relais 127.0.0.1:8788 (/zen/v1) · 8789 (/zen/go/v1)
                    ▼ SOCKS Tor 127.0.0.1:9050, nœud de sortie {us}
              opencode.ai
```

Au lancement depuis le raccourci menu, le **lanceur démarre Tor + les relais** et les **arrête quand tu fermes l'app** : rien ne tourne en permanence.

## Prérequis

- **Linux x86_64** (aucun build Windows/macOS/mobile dans ce fork)
- **OpenCode CLI** installé et authentifié sur la machine :
  `curl -fsSL https://opencode.ai/install | bash` puis `opencode auth login`
- **Node.js ≥ 18** dans le `PATH` (utilisé par les relais locaux)
- Une connexion Internet au premier lancement (bootstrap Tor, ~10–30 s)

## Installation sur une autre machine

### 1. Récupérer l'AppImage

Télécharge `3mber-Code-x86_64.AppImage` depuis la [release continue](https://github.com/valthvn/t3code-muse/releases/tag/continuous) (build roulant de la branche `muse`, renouvelé à chaque push). Dépose le fichier dans `~/Applications/` :

```bash
mkdir -p ~/Applications
mv ~/Téléchargements/3mber-Code-*-x86_64.AppImage ~/Applications/3mber-Code-x86_64.AppImage
chmod +x ~/Applications/3mber-Code-x86_64.AppImage
```

### 2. Premier lancement : installeurs intégrés

Au premier lancement sur une machine neuve, l'app affiche un écran de configuration **avant** l'écran principal :

1. **Installer OpenCode** (si absent) : lance l'installateur officiel (`curl -fsSL https://opencode.ai/install | bash`). Pense ensuite à t'authentifier : `opencode auth login`.
2. **Installer le bridge Muse** (Tor + relais) : exécute le script d'installation livré avec l'app.

« Passer pour l'instant » reste possible ; l'écran ne réapparaît plus ensuite. Sans bridge, l'app fonctionne normalement mais les modèles `muse-*` renvoient `RegionError` depuis l'Europe.

Le backend est **dans** l'AppImage, mais le bypass (Tor + relais + wrappers) est un setup machine : il est fourni dans ce repo et peut aussi s'installer en ligne de commande (bloc ci-dessous, équivalent aux boutons, si tu préfères le terminal).

```bash
git clone https://github.com/valthvn/t3code-muse.git
cd t3code-muse
bash scripts/muse-bridge/install.sh
# chemin d'AppImage non standard :
# bash scripts/muse-bridge/install.sh /chemin/vers/3mber-Code.AppImage
```

Le script installe dans `~/.local/share/opencode-tor/` (Tor — bundle officiel téléchargé si aucun Tor système n'est présent —, relais, config) et `~/.local/bin/` (`opencode-muse`, `opencode-muse-t3`, `3mber-code-launch`), plus le raccourci de menu **« 3mber Code »** avec son icône. Il ne nécessite pas root.

> Sans cette étape, l'app démarre normalement et les modèles hors `muse-*` fonctionnent (fallback automatique sur le CLI OpenCode système), mais les `muse-*` renverront `RegionError` depuis l'Europe.

### 3. Lancer

Ouvre **« 3mber Code »** depuis le menu des applications (jamais l'AppImage directement : le raccourci passe par le lanceur qui gère Tor). Choisis un modèle dans le composer — le badge **GO** = OpenCode Go, **API** = OpenCode Zen API :

- `opencode-go/muse-ember-1.1-free`
- `opencode/muse-ember-1.1-free`

Vérification rapide en terminal :

```bash
opencode-muse run --model opencode-go/muse-ember-1.1-free "Réponds exactement : MUSE_OK"
# → MUSE_OK
```

## Thème Ember-Nyx

Thème sombre « braises » (dégradés chauds en couches, washes, reflets et glows orange brûlé), inspiré des techniques du thème [Nyx](https://github.com/Deepusleepy/t3-nyx-theme). Depuis ce build, Ember-Nyx est **intégré comme thème par défaut** (ciel de braises généré derrière les panneaux translucides, opacité glass par défaut à 40 %). Pour l'appliquer sur un build antérieur, il s'installe avec le CLI `t3`, comme Nyx — appliqué immédiatement dans l'app desktop et le navigateur, sans réinstaller l'AppImage :

```bash
t3 theme set ember-nyx
```

Sur un build antérieur à son intégration, publie plutôt le fichier livré dans ce repo :

```bash
curl -fsSL https://raw.githubusercontent.com/valthvn/t3code-muse/muse/scripts/theme/ember-nyx.json -o ember-nyx.json
t3 theme set ember-nyx.json
```

Le dernier thème installé devient actif. Pour revenir au thème par défaut stock : `t3 theme set t3-chat` ou le sélecteur de thèmes dans Réglages → Apparence. Le ciel de braises est généré par `scripts/theme/art.py` (+ `theme.css`, `build.py`, même pipeline que Nyx) ; régénérer le JSON : `python3 scripts/theme/build.py`, puis ré-inliner les couleurs/css dans `packages/shared/src/themePalettes.ts` (`EMBER_NYX_THEME`).

## Build depuis les sources

Aucune compilation locale n'est nécessaire : pousse sur la branche `muse` (ou lance `workflow_dispatch`), GitHub Actions build l'AppImage sur `ubuntu-24.04` (plafond glibc 2.39 du packaging), la publie en artefact (30 jours) et la pousse sur la release continue. Détails dans [MUSE_T3_INTEGRATION.md](./MUSE_T3_INTEGRATION.md).

## Dépannage

| Symptôme | Cause probable | Fix |
| --- | --- | --- |
| `RegionError` sur `muse-*` | Bridge absent ou Tor éteint | `bash scripts/muse-bridge/install.sh`, puis relance l'app depuis le menu |
| Modèle « Unavailable » | Provider pas encore prêt (bootstrap Tor) | Attends ~30 s au premier lancement, puis rouvre le sélecteur |
| Provider OpenCode indisponible | CLI `opencode` absent/non authentifié | Installe-le (voir Prérequis) et `opencode auth login` |
| Relais qui ne répondent pas (`127.0.0.1:8788`) | Node absent du `PATH` ou port occupé | Vérifie `node -v` ≥ 18 ; logs dans `~/.local/share/opencode-tor/logs/` |
| Premier message très lent | Circuit Tor en cours de création | Normal au cold start ; vérifier `logs/tor.log` (« Bootstrapped 100% ») |
| Build Gradle/Loom qui casse entre deux worktrees | `GRADLE_USER_HOME` partagé (défaut `~/.gradle`) | Donne à chaque worktree son propre cache : `export GRADLE_USER_HOME="$PWD/.gradle-cache"` avant les builds ; l'app affiche un avertissement « Shared Gradle cache » dans la carte de préparation |

Logs utiles : `~/.local/share/opencode-tor/logs/` (tor, relais, appels provider), `~/.3mber/userdata/logs/` (app — séparée de l'officiel `~/.t3`).

## Limitations

- Linux x86_64 uniquement, build **non signé** (AppImage de la release continue, pas un installeur)
- Provider unique : OpenCode (les autres providers amont sont retirés des réglages)
- Le bridge s'installe par machine (boutons au premier lancement ou script ci-dessus) ; le CLI OpenCode et son compte restent à provisionner. Désinstallation : `bash scripts/muse-bridge/install.sh --uninstall` (`--purge` pour tout effacer)
- Le bridge contourne une restriction géographique du fournisseur de modèles (sortie Tor US) ; vérifie que ton usage est compatible avec ses conditions
- Les caches Gradle/Loom restent partagés par défaut entre worktrees : l'app le signale, l'isolation se fait via `GRADLE_USER_HOME`
- Fork personnel, sans support ni garantie ; l'updater automatique et la télémétrie T3 sont retirés

## Licence

Code sous licence MIT (voir [LICENSE](./LICENSE)). « T3 Code » et son logo sont des marques de leurs auteurs ; 3mber Code n'est affilié à aucun d'eux. Détails : [FORK_NOTICE.md](./FORK_NOTICE.md).
