# Intégration T3 Code ↔ Muse (OpenCode + Tor)

Fork local de `pingdotgg/t3code` ne gardant qu'**un seul provider : OpenCode**, et branché sur
le système `opencode-muse` (Tor exit US + relais locaux) pour que les modèles Meta `muse-*`
fonctionnent sans `RegionError: This model is not available in your country`.

## 1. Clone et versions

- Dépôt : `https://github.com/pingdotgg/t3code`
- Commit cloné : `bb3d32f7cd7f8e1251c07dc931a5baec6de9bd9c` (2026-12-09), `apps/server` v0.1.15
- Chemin local : `/home/valentint/t3code-muse`
- Licence amont : MIT (fork perso, non redistribué)

Outils installés sans root :

| Outil                     | Version | Emplacement                                                 |
| ------------------------- | ------- | ----------------------------------------------------------- |
| Vite+ (`vp`)              | 1.10.0  | `~/.local/share/vite-plus/bin/vp`                           |
| Node (pinned par le repo) | 26.14.0 | `~/.local/share/vite-plus/js_runtime/node/26.14.0/bin/node` |
| pnpm (shim vp)            | 12.26.0 | `~/.local/share/vite-plus/bin/pnpm`                         |

Installation (reproductible) :

```bash
curl -fsSL https://vite.plus | bash
export PATH="$HOME/.local/share/vite-plus/bin:$PATH"
```

Le shim `node` de vp résout la version pinned du repo. **Ne pas** lancer le serveur packagé avec
le Node système v22.14 : il n'a pas les API `node:sqlite` requises (`UnsupportedNodeSqliteVersionError`).

## 2. Architecture providers trouvée

- Le registre runtime est `apps/server/src/provider/builtInDrivers.ts`
  (`BUILT_IN_DRIVERS`, `BUILT_IN_USAGE_DRIVERS`). Les instances par défaut sont dérivées de ce
  registre (`ProviderInstanceRegistryHydration.ts` → `deriveProviderInstanceConfigMap`).
- Le catalogue client (icônes, labels, schémas de settings) est
  `packages/client-runtime/src/providerClients.ts`.
- Les noms affichés / modèles par défaut sont dans `packages/contracts/src/model.ts`.
- Chaque provider est un package `packages/provider-<nom>` avec un `driver` côté serveur.
- **OpenCode** : `packages/provider-opencode/src/server/driver.ts` construit l'instance, puis
  `OpenCodeRuntime.ts` lance le binaire avec :

  ```
  <binaryPath> serve --hostname=127.0.0.1 --port=<port aléatoire>
  ```

  T3 injecte `OPENCODE_SERVER_PASSWORD` et `OPENCODE_CONFIG_CONTENT` (par défaut `"{}"`), et
  passe l'environnement de l'instance (`mergeProviderInstanceEnvironment`). Le provider est
  désactivé par défaut dans l'amont ; ici il est activé par défaut.

## 3. Providers retirés

Retirés du registre runtime, du catalogue client, des noms affichés, des défauts de modèles,
du registre des policies managées et de la gestion des secrets :

- Codex (`codex`)
- Claude (`claudeAgent`)
- Cursor / **Grok Build** (`cursor`)
- Grok Build ACP legacy (`grok`)
- **fx**
- **Kiro**
- **Muse Code** (`muse`) — l'agent Muse Code est retiré ; les **modèles** `muse-*` restent
  disponibles _via OpenCode_, ce qui est l'objectif.
- **Pi**
- **Antigravity**
- **ACP Registry** générique (`acpRegistry`) et le provider de replay dev
- Les readers d'usage autres qu'OpenCode

Les packages `packages/provider-*` restent sur disque et dans `apps/server/package.json`
(utilisés par des tests amont), mais ils ne sont **plus enregistrés au runtime** : ils
n'apparaissent pas dans l'UI et ne lancent aucun process.

## 4. Câblage Muse / Tor

### Wrapper

`~/.local/bin/opencode-muse-t3` (source versionnée unique : `scripts/muse-bridge/opencode-muse-t3`,
installée par `scripts/muse-bridge/install.sh` qui copie aussi `opencode-muse` et `3mber-code-launch`) :

1. démarre Tor Expert Bundle si `127.0.0.1:9050` est fermé (scope systemd transitoire `systemd-run --user --scope --collect`, repli `setsid` ; `ExitNodes {us}`) — le scope échappe au cgroup jetable de l'appelant (slice terminal/agent) qui sinon tue Tor/relais en fin de session alors que d'autres serveurs les utilisent encore ;
2. démarre les 2 relais si besoin :
   - `8788` → `https://opencode.ai/zen/v1` (provider `opencode`)
   - `8789` → `https://opencode.ai/zen/go/v1` (provider `opencode-go`)
2b. enregistre son PID comme « owner » et lance `relay-supervisor` si besoin : le supervisor est le **seul spawner** de Tor et des relais — il les relance s'ils meurent en cours de session (au lieu d'un `ECONNREFUSED` jusqu'au redémarrage), les sonde en HTTP (un relais wedgé mais à l'écoute est tué et respawné), et s'arrête, en tuant uniquement Tor/relais qu'il a lui-même démarrés, quand plus aucun owner n'est vivant. Les wrappers/launcher ne spawnent plus rien directement ; les logs sont en append (attente du bootstrap par offset de fichier) ;
3. attend `Bootstrapped 100` **uniquement pour `serve`** (les probes `--version` ont un timeout
   de 10 s et ne doivent pas attendre Tor) ;
4. force **les deux** variables de config :
   - `OPENCODE_CONFIG=$HOME/.local/share/opencode-tor/tor.json`
   - `OPENCODE_CONFIG_CONTENT=<contenu de tor.json>` — indispensable car T3 écrase sinon
     `OPENCODE_CONFIG_CONTENT` avec `"{}"` ;
5. `exec opencode "$@"`.

Le wrapper journalise ses appels dans `~/.local/share/opencode-tor/logs/t3-calls.log`.

### Côté T3

- `packages/provider-opencode/src/settings.ts` : binaire par défaut =
  `~/.local/bin/opencode-muse-t3`, provider activé par défaut.
- `packages/provider-opencode/src/server/driver.ts` : toute valeur `binaryPath` vide ou égale à
  `opencode` est redirigée vers le wrapper. Un chemin absolu personnalisé reste respecté
  (mais court-circuite Tor — à éviter).
- `packages/contracts/src/settings.ts` : OpenCode n'est plus dans les providers désactivés par
  défaut ; son instance par défaut est activée.
- `packages/contracts/src/model.ts` : modèle par défaut `opencode/muse-ember-1.1-free`.

T3 ne lance donc jamais `opencode` directement : il lance le wrapper, qui démarre Tor/relais,
force la config, puis `exec opencode serve ...`. La sélection de modèle reste celle d'OpenCode :
`opencode/muse-ember-1.1-free`, `opencode-go/muse-ember-1.1-free`,
`opencode-go/muse-spark-1.2-contributor`, etc.

## 5. Fichiers modifiés

```
apps/server/src/provider/builtInDrivers.ts                  registre = OpenCode seul
apps/server/src/provider/ProviderInstanceRegistryHydration.ts retrait du replay ACP dev
apps/server/src/policy/managedProviders.ts                  policies = OpenCode seul
apps/server/src/settingsSecrets.ts                          secrets provider = OpenCode seul
apps/server/src/binMain.ts                                  retrait du worker Cursor SDK
packages/client-runtime/src/providerClients.ts              catalogue client = OpenCode
packages/contracts/src/model.ts                             noms/modèles par défaut
packages/contracts/src/settings.ts                          activation par défaut OpenCode
packages/provider-opencode/src/settings.ts                  wrapper + enabled
packages/provider-opencode/src/server/driver.ts             normalisation binaryPath
scripts/muse-bridge/{install.sh,relay.js,relay-supervisor,opencode-muse,opencode-muse-t3,3mber-code-launch}  bridge (source unique)
MUSE_T3_INTEGRATION.md                                      ce document
```

## 6. Install / build / run

```bash
# 1. Outils
curl -fsSL https://vite.plus | bash
export PATH="$HOME/.local/share/vite-plus/bin:$PATH"

# 2. Dépendances
cd /home/valentint/t3code-muse
vp i

# 3. Wrapper Muse
bash scripts/muse-bridge/install.sh
~/.local/bin/opencode-muse-t3 --version   # doit afficher opencode v2.x

# 4. Typecheck
vp run --filter t3 --filter @t3tools/provider-opencode \
     --filter @t3tools/contracts --filter @t3tools/client-runtime typecheck

# 5a. Build serveur + web
vp run --filter t3 build:bundle
vp run --filter @t3tools/web build

# 5b. Lancer le serveur packagé (Node 26 de vp obligatoire)
NODE26="$HOME/.local/share/vite-plus/js_runtime/node/26.14.0/bin/node"
"$NODE26" apps/server/dist/bin.mjs serve \
  --base-dir /tmp/t3muse-home --port 13800 --host 127.0.0.1 --no-browser
# Ouvrir la "Pairing URL" affichée.

# Alternative dev (HMR)
vp run dev            # serveur + web
# ou
vp run dev:server
vp run dev:web
```

> Attention : le binaire déjà présent `~/.local/bin/t3` (v0.1.13, symlink vers `~/.t3/bin/t3`)
> est l'ancienne version non patchée. Pour bénéficier du fork, lancer
> `apps/server/dist/bin.mjs` (v0.1.15 buildée) ou `vp run dev`, pas l'ancien `t3`.

## 7. Preuves de test (exécutées)

Test end-to-end à travers **le serveur T3 packagé**, base neuve `/tmp/t3muse-home` :

1. T3 lance le wrapper puis OpenCode :
   `~/.local/share/opencode-tor/logs/t3-calls.log`

   ```
   args=--version
   args=serve --hostname=127.0.0.1 --port=39507
   ```

   Le process OpenCode lancé par T3 porte bien :
   `OPENCODE_CONFIG=/home/valentint/.local/share/opencode-tor/tor.json`
   et `OPENCODE_CONFIG_CONTENT` = contenu de `tor.json`.

2. Provider OpenCode `ready` avec 44 modèles (`/tmp/t3muse-home/caches/opencode.json`) :

   ```
   status=ready version=2.5.0
   opencode/muse-ember-1.1-free
   opencode-go/muse-ember-1.1-free
   opencode-go/muse-spark-1.2-contributor
   opencode-go/muse-spark-1.3-contributor
   ```

3. Thread T3 réel, provider `opencode`, modèle `opencode/muse-ember-1.1-free` :

   ```
   {"status":"completed","reply":"MUSE_OK","error":null}
   ```

4. Second modèle/provider `opencode-go/muse-ember-1.1-free` :

   ```
   {"status":"completed","reply":"GO_OK","error":null}
   ```

5. Les relais confirment des 200 :

   ```
   relay-zen.log : [200] POST /zen/v1/responses (horodaté, délai jusqu'aux en-têtes)
   relay-go.log  : [200] POST /zen/go/v1/responses (horodaté, délai jusqu'aux en-têtes)
   ```

6. `GET /` sur le serveur packagé renvoie `HTTP/1.1 200 OK` avec l'UI web.

7. Typecheck server + provider-opencode + contracts + client-runtime : 4/4 OK.
   Build serveur (`vp run --filter t3 build:bundle`) et web (`vp run --filter @t3tools/web build`) OK.

## 8. Limites restantes

- **Desktop Electron / AppImage non construits** : pas de root, pas de Rust/cargo, pas de
  `libsecret` dev. Le livrable principal est le **serveur web** + provider OpenCode patché, testé.
- Sans Rust, le _resource monitor_ natif n'est pas construit ; T3 démarre sans télémétrie de
  process (non bloquant).
- Les packages des providers retirés restent dans l'arbre/les dépendances (tests amont), mais
  sont inutilisés au runtime. On peut les supprimer plus tard avec un nettoyage de lockfile.
- Les anciens threads des providers retirés restent lisibles, mais toute nouvelle exécution
  sur ces providers est indisponible (`Driver '…' is not registered in this build`).
- Le bypass Tor ne couvre que les appels modèles des providers OpenCode (`opencode`,
  `opencode-go`). Les autres appels réseau de T3 (git, mises à jour, etc.) passent en direct.
- Un `binaryPath` OpenCode personnalisé en chemin absolu n'est pas réécrit : il faut pointer
  explicitement vers `~/.local/bin/opencode-muse-t3` pour garder le bypass.
- L'AppImage/desktop n'a pas été validée ; se référer au runbook amont
  `docs/operations/00_development.md` et installer les prérequis système pour la produire.

## 3mber Code (desktop-only, multiplateforme)

Le fork est devenu **3mber Code**, repo 100 % desktop (aucune app mobile) :

- **Mobile supprimé** : `apps/mobile/`, `apps/mobile-nitro/`, les 11
  workflows `.github/workflows/mobile-*.yml`, les scripts racine `mobile:*`
  et les références workspace associées. Les packages partagés
  (`contracts`, `client-runtime`, `provider-opencode`, …) sont conservés.
  Des blocs de lint `vite.config.ts` ciblant encore `apps/mobile/**`
  subsistent comme globs morts (ils ne matchent plus rien).
- **Identité** : `productName` = « 3mber Code »
  (`apps/desktop/package.json`), titre/splash web renommés, `appId`
  packaging = `app.threember.code`, artefacts `3mber-Code-…`.
  Les packages internes `@t3tools/*` ne sont pas renommés.
  Séparation des données : profil Electron `3mber-code` (au lieu de
  `t3code-v2`) et base-dir serveur par défaut `~/.3mber` (au lieu de
  `~/.t3`) — l'ancien `~/.t3` n'est pas migré, c'est voulu.
- **Auto-updater retiré** : dépendance `electron-updater` supprimée,
  service `ElectronUpdater` stubbé en no-op (interface conservée pour
  `DesktopUpdates`), et le packaging force `publish: null` de façon
  systématique (aucun `app-update.yml` généré).
- **Télémétrie/relay/Clerk désactivés dans les builds** : le workflow
  dédié ne définit ni `T3CODE_TELEMETRY_CHANNEL`, ni `T3CODE_RELAY_URL`,
  ni `T3CODE_CLERK_*`, et force `T3CODE_TELEMETRY_ENABLED=false`.
  Aucun secret requis.
- **Builds** : `.github/workflows/build-desktop-3mber.yml` (branche
  `muse`, `workflow_dispatch`) produit un seul artefact : Linux x64
  AppImage (`ubuntu-24.04`, glibc 2.39). 3mber Code est **Linux
  uniquement** : les jobs Windows/macOS ont été retirés du workflow
  (choix produit, ils ne sont plus construits ni livrés).
- **Logo définitif** : intégré dans `assets/prod/` sous les mêmes noms de
  fichiers (tuile 1024 pour universal/macOS/iOS, déclinaisons web et
  `.ico` multi-tailles). Le projet `.icon` macOS reste l'ancien : le
  packaging DMG génère `icon.icns` depuis `black-macos-1024.png`.
