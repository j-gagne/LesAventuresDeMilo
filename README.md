# Les aventures de Milo

Jeu éducatif solo en français, destiné en priorité à l'iPhone en paysage.
La phase 1A fournit un terrain temporaire pour tester déplacements, collisions,
navigation, joystick et caméra. Il ne représente pas la qualité artistique finale.

**Phase 0 officiellement validée**, avec essais manuels sur ordinateur et iPhone
confirmés par l'utilisateur. **Phase 1A officiellement validée le 17 décembre 2026** :
essais ordinateur/iPhone réussis, huit scénarios du correctif Safari validés,
multitouch fonctionnel, fluidité observée de 60 FPS et essai réussi avec Milo.
Ces résultats sont rapportés par l'utilisateur, sans mesures détaillées supplémentaires.
La validation définitive inclut le correctif caméra `c0bfffa`. La
[PR #2](https://github.com/j-gagne/LesAventuresDeMilo/pull/2) est fusionnée dans `main`.
**Phase 1B.1 validée.** L’utilisateur a approuvé en jeu la marche définitive de Milo dans les quatre directions. Voir le [bilan et les essais](docs/phase-1b1.md).

## Phase 4B — Fabriquer avec Pierre

**Phase terminée et validée manuellement sur iPhone par l’utilisateur.**

Au nord de la place, parler à Pierre et choisir « Fabriquer un objet ».
Comparer le coût avec les matériaux du sac, puis toucher « Fabriquer ».
Le meuble rejoint la réserve de la maison, accessible avec « Décorer ».
Chaque exemplaire se place séparément. Les coffres partagent le même contenu.

Voir [les douze recettes et le bilan de la phase 4B](docs/phase-4b-fabrication.md).

## Phase 4A — La maison de Milo

**Phase terminée et validée manuellement sur iPhone par l’utilisateur.**

Dans le village, toucher « Maison » ou la porte du chalet vert près de Sophie.
À l’intérieur, toucher le coffre pour transférer des objets ou « Décorer » pour
placer, déplacer, ranger et recolorer le mobilier. Le jeu enregistre les choix
sur l’appareil. Le [bilan de la phase 4A](docs/phase-4a-maison.md) décrit aussi
le catalogue temporaire accessible avec `?debug=1`.

## Phase 3C — Outils et récolte

L’utilisateur a validé toutes les fonctionnalités et animations sur iPhone.

Sur la place, parle à Za pour obtenir la hache et à Jo pour obtenir la pioche.
Près du verger, Flo t’offre l’arrosoir. Touche un érable, un rocher ou une
plantation pour t’en approcher. Appuie sur le bouton proposé ou sur T pour
agir. Chaque pression donne un coup. Les récompenses vont directement dans le sac.

Voir [les règles et la validation de la phase 3C](docs/phase-3c-outils.md).

## Phase 3A — Mon sac

Phase officiellement validée par l’utilisateur.

Dans le village, toucher un objet brillant pour le rejoindre et le ramasser, ou
utiliser « Ramasser » à proximité (touche R). « Mon sac » (I) met la partie en
pause. Fermer avec la croix, I ou Échap. Les quantités et le solde sont enregistrés
sur cet appareil à chaque collecte. Garder la même adresse, le même port et
le même navigateur pour retrouver le sac. Voir [la procédure de validation](docs/phase-3-inventaire.md).

## Phase 2 — Habitants des Érables

Phase officiellement validée après les essais visuels et fonctionnels sur iPhone.

Sur la carte principale, toucher un habitant pour le rejoindre et lui parler.
À proximité, utiliser aussi le bouton « Parler à… » ou la touche E. Le joystick,
le clavier ou une autre destination annulent l’approche. Fermer le dialogue avec
« Au revoir ! » ou Échap. Voir le [parcours de validation](docs/phase-2-pnj.md).

## Phase 1C — Village des Érables

**Phase 1C officiellement validée.** L’utilisateur confirme la réussite de la validation
visuelle et fonctionnelle sur son iPhone. Les 23 tests unitaires ciblés et les deux
essais de traversée du pont sous Chromium et WebKit mobile simulé ont réussi.
Aucun relevé chiffré de fluidité sur iPhone n’a été communiqué pour cette carte.

La carte par défaut ouvre la place de la fontaine. Suivre la rue vers l’est pour
traverser le pont, puis remonter vers la bibliothèque ou descendre vers le potager.
Les commerces sont au nord de la place. Au sud, la promenade dessert la maison
de Milo à l’ouest, la mairie à l’est et le quai au bord de la baie.

Cette zone de 120 × 80 tuiles utilise les 69 PNG du kit d’extension, vérifiés avec
le manifeste de `art/incoming/erables-extension/`. Les planches et les aperçus
restent hors production. La grille d’eau définit les obstacles des rives. Seul
le tablier du pont donne accès à l’autre rive. Le quai est décoratif.
Les bâtiments, le jardin, le mobilier et les coffres n’ont aucune interaction.

Pour reproduire le parcours sur iPhone, ouvrir le build en paysage sur le réseau local,
puis comparer le passage sur le pont au joystick et au toucher depuis les deux
rives. Essayer de sortir latéralement du pont et longer les berges. Vérifier
aussi la profondeur près des arbres et des façades. Utiliser `?debug=1`
pour visualiser les emprises et relever la fluidité après un tour du village.

## Calibration 1B.2 validée sur iPhone

L’utilisateur a validé les proportions, les graphismes, la profondeur, les déplacements
et le zoom actuel. Voir le [bilan de la calibration et des tests WebKit](docs/phase-1b2.md).

Ouvrir la calibration avec `?map=calibration`. Le paramètre `?map=movement-test`
rétablit le terrain de régression de la phase 1A. Ajouter `?debug=1` au village ou
`?map=movement-test&debug=1` au terrain technique pour mesurer chaque scène séparément.

Les PNG du kit proviennent de `art/incoming/erables/`. Seuls l’atlas, les huit décors,
la maison et l’érable sont copiés dans `public/assets/erables/`. Le sol de cette
petite carte est composé une fois à taille native. Les variantes changent selon
les coordonnées. Le tracé suit les transitions de la carte témoin.
Les emprises sont centrées horizontalement et se terminent au niveau des pieds (60 × 34 au tronc,
234 × 96 à la maison). Tester le passage devant et derrière chaque objet, notamment
près des racines et du seuil. Les mesures du terrain technique ne permettent pas
de conclure sur les performances du village.

## Prérequis et installation

- Node.js **24.21.0**, npm **12.1.0** : installations globales conservées.
- Dépendances locales fixées dans `package.json` et `package-lock.json`.
- Pour développer, disposer du dépôt privé `MiloLearningEngine` à côté du jeu. Après chaque `npm ci`, réinstaller sa distribution verrouillée. Voir [les phases 5A.2 et 5A.3](docs/phase-5a-education.md).
- Aucun compte ni secret pour jouer. Les défis disposent d’une copie embarquée du programme scolaire.

Depuis la racine du dépôt :

```powershell
npm ci
npm run engine:install
npx --no-install playwright install chromium webkit
npm run dev
```

Ouvrir `http://127.0.0.1:5173/` en paysage. Utiliser les flèches, WASD ou ZQSD,
le joystick en bas à gauche, ou toucher une destination. Échap arrête le déplacement.
Le joystick et le clavier annulent le trajet automatique. En portrait, le jeu
s'arrête et invite à tourner l'appareil; un nouveau geste est nécessaire au retour.
En développement et en production, ajouter `?debug=1` à l’URL pour afficher
« Mesures » et « Test tactile » dans le village. Les mesures restent sur l'appareil.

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
4. Tourner l'iPhone et suivre la [procédure de validation 1A](docs/phase-1a-validation.md).
   Ajouter `?debug=1` à l'adresse pour consulter FPS, temps de frames et navigation,
   sans Mac ni débogueur distant. Utiliser Safari directement, sans installation PWA.
5. Arrêter le serveur avec `Ctrl+C` une fois l'essai terminé.

Si Windows demande un accès réseau, autoriser Node sur le réseau **privé** utilisé
pour le test. En cas d'échec, vérifier le pare-feu, le VPN et l'isolation des clients
du Wi-Fi. Aucune règle de pare-feu ni de routeur n'est modifiée par les scripts.
`ipconfig` permet de retrouver l'adresse IPv4 du PC.

Cette méthode sert les fichiers construits et ne publie pas le projet sur
Internet. Aucun tunnel, compte ou hébergeur n'est requis. HTTP local suffit pour
ce prototype WebGL; les futurs essais de service worker/PWA nécessiteront HTTPS.
WebKit automatisé ne constitue pas une validation d'iPhone réel ni d'iOS 16.4.

## Architecture et hébergement

- `src/domain/` : déplacement, collisions, navigation et réponse du joystick, sans Phaser.
- `src/content/` : carte temporaire et réglages techniques ajustables.
- `src/game/` : scènes Phaser, rendu du personnage et du terrain temporaire et traduction des commandes DOM.
- `src/platform/` : chemins de ressources et mesures locales de performance.
- `src/ui/` : conteneur responsive, zones sûres et diagnostic facultatif.
- `public/assets/manifest.json` : provenance des ressources du jeu.
- `tests/` : tests unitaires et navigateur.
- `scripts/` : contrôles du contenu et des builds.
- `docs/references/` : références artistiques officielles, jamais copiées dans le build.

Voir [les décisions de phase 0](docs/phase-0.md) et
[l'architecture de phase 1A](docs/phase-1a.md).

`npm run build` produit `dist/` avec une base relative `./`, utilisable à la racine
ou dans un dossier d'un hébergeur statique. Pour une base explicite :

```powershell
npm run build -- --base=/mon-jeu/
```

## Publication sur GitHub Pages

Chaque push sur `main` déclenche le workflow Pages. Il réutilise les contrôles
de Qualité (typage, lint, tests unitaires, contenu et deux builds), puis publie
uniquement le dossier vérifié `dist-subpath/` avec la base `/LesAventuresDeMilo/`.
Pour republier manuellement, utiliser **Actions → Déployer GitHub Pages → Run workflow**
sur **main**. Les mêmes contrôles s’appliquent.

Les PR et le déclenchement manuel de **Qualité** ajoutent Playwright sur
Chromium et WebKit, à la racine et en sous-chemin, sans publication.

[Ouvrir le jeu](https://j-gagne.github.io/LesAventuresDeMilo/) sans compte.
La sauvegarde IndexedDB reste dans le navigateur, par origine. Une partie
locale ne se transfère donc pas automatiquement vers GitHub Pages.
Pour la transférer manuellement ou conserver une copie avant une réinstallation,
ouvrir **Profil → ⚙ Paramètres → Ma partie**. Voir le [guide de sauvegarde et de restauration](docs/phase-5g-sauvegarde.md).

## Références et prochaine validation

- [Instructions permanentes](AGENTS.md)
- [Game design](GAME_DESIGN.md)
- [Direction artistique](ART_DIRECTION.md)
- [Architecture technique](TECHNICAL_DESIGN.md)
- [Roadmap](ROADMAP.md)
- [Conventions des ressources](docs/assets.md)
- [Bilan réel et limites de la phase 0](docs/phase-0-validation.md)

Les décisions de gameplay et les références restent inchangées. Le découpage
1A/1B/1C/1D est consigné dans la roadmap. Aucune étape supplémentaire sans accord,
ni en phase 2 sans validation visuelle et ergonomique sur iPhone réel.
