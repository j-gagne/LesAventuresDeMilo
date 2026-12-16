# Les aventures de Milo

Jeu éducatif solo en français, destiné en priorité à l'iPhone en paysage.
La phase 0 fournit uniquement une scène WebGL vide et les outils de développement.
L'écran affiché est un témoin technique provisoire, pas une proposition artistique.

**Phase 0 officiellement validée**, avec essais manuels sur ordinateur et iPhone
confirmés par l'utilisateur. La phase 1A n'est pas commencée.

## Prérequis et installation

- Node.js **24.21.0**, npm **12.1.0** : installations globales conservées.
- Dépendances locales fixées dans `package.json` et `package-lock.json`.
- Aucun compte, backend, service externe ou secret nécessaire.

Depuis la racine du dépôt :

```powershell
npm ci
npx --no-install playwright install chromium webkit
npm run dev
```

Ouvrir `http://127.0.0.1:5173/`. Le message « La scène vide est prête. » confirme
que Phaser a chargé le manifeste local et effectué une frame de rendu.
Le fond vert uni est volontaire : aucune mécanique ni ressource graphique de jeu n'est intégrée.
En portrait, une invitation à tourner l'appareil est affichée.

Les navigateurs Playwright sont téléchargés dans le cache utilisateur Playwright;
aucun paquet npm global n'est ajouté ou modifié sur le poste.

## Vérifications

```powershell
npm run typecheck
npm run lint
npm test
npm run validate:content
npm run build
npm run build:test-path
npm run validate:dist
npm run test:e2e
```

Les deux builds doivent précéder `test:e2e`. Playwright démarre et arrête ses
serveurs sur les ports **4173** et **4174**, qui doivent être libres.
Il teste Chromium et WebKit mobile, à la racine et sous `/LesAventuresDeMilo/`.
Les traces et captures d'échec sont dans `test-results/`; le rapport est dans
`playwright-report/`. Ces dossiers sont ignorés par Git.

`validate:content` contrôle le manifeste de provenance des ressources. Il ne
valide aucun programme scolaire : aucun contenu pédagogique n'est encore intégré.
`validate:dist` contrôle les deux builds et recherche notamment les copies exactes
des références artistiques. Ce contrôle ne remplace pas la revue des futurs assets.

Autres commandes :

| Commande | Usage |
|---|---|
| `npm run test:watch` | Tests unitaires pendant le développement |
| `npm run preview` | Build disponible sur `http://127.0.0.1:4173/` |
| `npm run preview:lan` | Build accessible depuis le réseau local |
| `npm run dev:lan` | Serveur de développement accessible sur le réseau local |

## Essayer sur un véritable iPhone, sans PWA

La méthode recommandée utilise le **build de production** : elle ne dépend pas
des fonctionnalités plus récentes utilisées par le serveur de développement Vite.

1. Connecter le PC et l'iPhone au même réseau Wi-Fi privé.
2. Sur le PC, exécuter `npm run build`, puis `npm run preview:lan`.
3. Ouvrir dans Safari l'adresse **Network** affichée, par exemple
   `http://192.168.1.25:4173/` (utiliser l'adresse réelle du PC, pas cet exemple).
4. Tourner l'iPhone, vérifier le message de disponibilité puis portrait/paysage.
5. Arrêter le serveur avec `Ctrl+C` une fois l'essai terminé.

Si Windows demande un accès réseau, autoriser Node sur le réseau **privé** utilisé
pour le test. En cas d'échec, vérifier le pare-feu, le VPN et l'isolation des clients
du Wi-Fi. Aucune règle de pare-feu ni de routeur n'est modifiée par les scripts.
`ipconfig` permet de retrouver l'adresse IPv4 du PC.

Cette méthode sert les fichiers construits et ne publie pas le dépôt privé sur
Internet. Aucun tunnel, compte ou hébergeur n'est requis. HTTP local suffit pour
ce prototype WebGL; les futurs essais de service worker/PWA nécessiteront HTTPS.
WebKit automatisé ne constitue pas une validation d'iPhone réel ni d'iOS 16.4.

## Architecture et hébergement

- `src/game/` : démarrage Phaser et scène vide.
- `src/platform/` : chemins de ressources indépendants de l'hébergeur.
- `src/ui/` : conteneur responsive et zones sûres.
- `public/assets/manifest.json` : manifeste de production, vide en phase 0.
- `tests/` : tests unitaires et navigateur.
- `scripts/` : contrôles du contenu et des builds.
- `docs/references/` : références artistiques officielles, jamais copiées dans le build.

Les modules métier, contenu, sauvegarde et audio seront ajoutés à leur phase;
aucune abstraction vide n'est créée. Voir [les décisions de phase 0](docs/phase-0.md).

`npm run build` produit `dist/` avec une base relative `./`, utilisable à la racine
ou dans un dossier d'un hébergeur statique. Pour une base explicite :

```powershell
npm run build -- --base=/mon-jeu/
```

GitHub Pages est une option, pas une exigence; ses conditions pour un dépôt privé
seront vérifiées uniquement si cette option est retenue. Aucun hébergement n'est
configuré. Le workflow CI contrôle le projet sans publier ni déployer.
Sur son runner éphémère uniquement, il prépare npm 12.1.0 pour reproduire le poste.

## Références et prochaine validation

- [Instructions permanentes](AGENTS.md)
- [Game design](GAME_DESIGN.md)
- [Direction artistique](ART_DIRECTION.md)
- [Architecture technique](TECHNICAL_DESIGN.md)
- [Roadmap](ROADMAP.md)
- [Conventions des ressources](docs/assets.md)
- [Bilan réel et limites de la phase 0](docs/phase-0-validation.md)

Les décisions de gameplay et les références restent inchangées. Le découpage
1A/1B/1C/1D est consigné dans la roadmap. Aucune phase 1 n'est commencée et aucun
passage en phase 2 n'est autorisé sans validation visuelle et ergonomique sur iPhone réel.
