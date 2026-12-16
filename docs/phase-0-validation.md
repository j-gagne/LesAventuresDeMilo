# Phase 0 — bilan d'implémentation

Vérifications exécutées le 16 décembre 2026 sur Windows, depuis
`C:\GitHub\LesAventuresDeMilo`. Implémentation terminée et phase 0 validée par
l'utilisateur, y compris ses essais manuels sur ordinateur et iPhone. La phase 0
est officiellement validée et la fusion de la pull request #1 est autorisée.
L'implémentation de la phase 1A exige un nouvel accord.

## Versions réellement présentes

| Outil | Version |
|---|---|
| Node.js (installation conservée) | 24.21.0 |
| npm (installation conservée) | 12.1.0 |
| Phaser | 4.3.0 |
| TypeScript | 6.0.3 |
| Vite | 8.4.4 |
| Vitest | 5.1.2 |
| @playwright/test | 1.66.0 |
| ESLint | 10.17.0 |
| typescript-eslint | 8.76.0 |
| @eslint/js | 10.0.1 |
| @types/node | 24.19.5 |
| Chromium Playwright | 160.0.8195.19, build 1259 |
| WebKit Playwright | 27.2, build 2405 |

`npm list --depth=0` confirme les neuf dépendances directes sans conflit.
La liste npm globale est inchangée (npm 12.1.0 et Copilot déjà présent).
Les navigateurs Playwright et leurs auxiliaires sont dans le cache utilisateur
Playwright, hors Git; aucune installation npm globale locale n'a été modifiée.

## Commandes et résultats

| Vérification | Résultat réel |
|---|---|
| `npm install` | Succès : 134 paquets installés, 135 audités |
| `npm ci` | Succès depuis le lockfile : 134 paquets installés, 135 audités |
| `npm list --depth=0` | Versions exactes attendues, aucun paquet invalide |
| `npm audit` | 0 vulnérabilité signalée lors du contrôle |
| `npm run typecheck` | Succès des deux configurations; aucun `skipLibCheck` ajouté |
| `npm run lint` | Succès avec `--max-warnings 0` |
| `npm test` | 12 tests réussis, 1 fichier, 321 ms lors de l'exécution relevée |
| `npm run validate:content` | Succès : manifeste valide, 0 ressource de production |
| `npm run build` | Succès, base relative `./` |
| `npm run build:test-path` | Succès, base `/LesAventuresDeMilo/` |
| `npm run validate:dist` | Succès : 4 fichiers contrôlés dans chaque build |
| `npx --no-install playwright install chromium webkit` | Succès |
| `npm run test:e2e` | 12 tests réussis en 14,9 s, 0 ignoré, 0 nouvelle tentative |
| `git diff --check` | Succès; Git signale seulement sa conversion LF/CRLF Windows |

Les tests unitaires couvrent cinq variantes de base de ressources et sept chemins
vides, non locaux ou ambigus. Ils n'importent pas Phaser.

Les trois scénarios navigateur sont exécutés dans quatre configurations : Chromium
racine/sous-dossier et WebKit mobile racine/sous-dossier.

1. Chargement du manifeste local, disponibilité après une frame Phaser, contexte
   WebGL réel non perdu, canvas unique, titre et message attendus.
2. Six changements de dimensions, dont petit paysage, tablette, ordinateur,
   portrait puis retour paysage : canvas ajusté, message d'orientation et absence
   de débordement de document.
3. Rechargement propre, canvas unique, absence d'écriture localStorage et de service worker.

Chaque scénario contrôle les erreurs JavaScript, erreurs console, échecs HTTP,
requêtes échouées et requêtes vers une origine externe. Aucun n'a été détecté.
Les tests ne prétendent pas exercer des contrôles tactiles ou clavier inexistants en phase 0.

## Vérifications complémentaires réellement effectuées

- Démarrage du serveur Vite sur 127.0.0.1:5173, ouverture avec Chromium.
- Modification temporaire de `src/main.ts`, remplacement à chaud constaté, ancien
  canvas retiré et nouvelle scène prête avec un seul canvas. Fichier restauré à
  l'identique, aucune erreur JavaScript. Ce contrôle ponctuel n'est pas un test CI
  qui modifierait les sources.
- Captures paysage 844 × 390 et portrait 390 × 844 inspectées visuellement.
  Fichiers locaux ignorés : `test-results/phase-0-landscape.png` et
  `test-results/phase-0-portrait.png` (une nouvelle exécution Playwright peut les effacer).
- Preview avec `--host 0.0.0.0` : HTML et manifeste accessibles depuis le PC par son
  adresse IPv4 locale. Aucun second appareil n'a participé à cet essai.
- Serveurs de vérification arrêtés après les contrôles.
- Absence de changement dans AGENTS.md, GAME_DESIGN.md, ART_DIRECTION.md et les
  quatre références graphiques; dossiers générés correctement ignorés par Git.

## Difficultés corrigées et limites

- Vitest utilise `allowOnly: false` pour refuser les tests exclusifs; une première
  configuration avec `forbidOnly` a été rejetée par TypeScript puis corrigée.
- Vite verrouille par défaut les previews concurrentes d'un même projet. Le deuxième
  serveur utilise l'option officielle `--bypass-lock`, sur un autre port et un autre
  dossier de build. Aucun test ni contrôle d'erreur n'est désactivé.
- Le build signale un bloc JavaScript de **1 550,49 kB minifié / 413,83 kB gzip**
  à la racine, principalement Phaser. L'avertissement reste visible; son seuil n'a
  pas été augmenté. Les optimisations seront décidées avec les mesures du prototype.
- Les avertissements `NO_COLOR`/`FORCE_COLOR` viennent de l'environnement des outils
  en ligne de commande; ils ne sont pas des erreurs console de l'application.
- CI GitHub créée et actions épinglées par SHA. Les exécutions Linux du commit initial
  `e737b50` ont réussi pour le [push](https://github.com/j-gagne/LesAventuresDeMilo/actions/runs/49864651248)
  et la [pull request](https://github.com/j-gagne/LesAventuresDeMilo/actions/runs/49864706185) :
  installation, typecheck, lint, 12 tests unitaires, validations, deux builds et
  12 tests navigateur. Les résultats locaux ci-dessus restent distincts.
- **Essais manuels sur ordinateur et iPhone validés par l'utilisateur.** Codex n'a pas
  effectué lui-même les essais sur appareil physique. Le modèle et la version iOS
  ne sont pas précisés : cela ne constitue pas une certification de Safari 16.4 exact,
  du multitouch futur, de l'audio, de la mémoire ou de la tenue des 60 FPS.
- Aucun contenu pédagogique à valider; le contrôle disponible porte sur le manifeste
  de ressources, pas sur un contrat inventé de MiloApprend-Content.
- Pas de sauvegarde, offline, PWA ni déploiement implémentés, conformément au périmètre.

## Fichiers créés et modifiés

Modifiés : `README.md`, `TECHNICAL_DESIGN.md`, `ROADMAP.md`.
Ils consignent les décisions approuvées, les commandes et les sous-phases 1A à 1D;
aucune décision de gameplay ou référence artistique n'est modifiée.

Créés :

```text
.github/workflows/ci.yml
.gitignore
.node-version
.npmrc
package.json
package-lock.json
index.html
tsconfig.json
tsconfig.node.json
vite.config.ts
vitest.config.ts
playwright.config.ts
eslint.config.mjs
src/main.ts
src/game/createGame.ts
src/game/scenes/BootScene.ts
src/platform/assetUrl.ts
src/ui/shell.css
public/assets/manifest.json
tests/unit/assetUrl.test.ts
tests/e2e/boot.spec.ts
scripts/validate-content.mjs
scripts/validate-dist.mjs
docs/assets.md
docs/phase-0.md
docs/phase-0-validation.md
```

Les dépendances, builds, caches et rapports sont des fichiers locaux générés ignorés.

## Acceptation et prochain jalon

Les critères locaux de phase 0 sont satisfaits : installation reproductible,
typecheck, lint, tests et builds réussis, scène vide fonctionnelle en WebGL,
chemins portables, références exclues, documentation et CI préparées, aucun backend.
L'utilisateur a validé ces résultats et ses essais manuels sur ordinateur et iPhone.
Les contrôles GitHub Actions ont également réussi sur Linux; les nouveaux commits
et la fusion restent soumis au même workflow, sans affaiblissement des tests.

Branche de réalisation : `codex/phase-0-foundations`, créée depuis `b07d70f`.
Référence d'intégration vers `main` : [pull request #1](https://github.com/j-gagne/LesAventuresDeMilo/pull/1).
La fusion est autorisée; aucune publication du jeu n'est demandée. Le prochain jalon
sera **1A**, uniquement après approbation de son plan. L'appareil de référence annoncé
pour les prochains essais est un iPhone 18 Pro sous iOS 27.2.1; ce choix ne certifie pas
le minimum provisoire iOS 16.4. La fidélité visuelle et l'essai iPhone du prototype
conditionnent toujours la fin de la phase 1 et tout passage à la phase 2.
