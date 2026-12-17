# Phase 1A — bilan et validation manuelle

Implémentation sur `codex/phase-1a-movement`, issue de `main` au commit
`77052c9a385b2198f56eb423e6ffc47200cc34c6`. **Phase 1A officiellement validée par
l'utilisateur le 17 décembre 2026**, avec autorisation de commit, push, pull request
et, initialement, fusion après réussite des vérifications et de GitHub Actions.
La validation définitive inclut désormais `c0bfffa`, les essais ordinateur/iPhone,
les essais avec Milo et les vérifications automatisées, confirmés par l'utilisateur.
La PR #2 a été fusionnée (`e5f42cd`) après un contrôle ponctuel : push et PR réussis
sur `c0bfffa`. Aucune CI après fusion n'est attendue ou surveillée par Codex.
Seule la préparation du plan de 1B est autorisée, sans production ni implémentation.

## Validation manuelle confirmée par l'utilisateur

| Essai ou observation | Résultat communiqué |
|---|---|
| Tests manuels sur ordinateur | Tous réussis |
| Tests manuels sur iPhone | Tous réussis |
| Huit scénarios de validation du correctif de zoom Safari | Tous réussis |
| Multitouch | Fonctionnement correct confirmé |
| Fluidité du prototype | 60 FPS observés |
| Essai avec Milo | Réussi |

Ces résultats proviennent de la confirmation explicite de l'utilisateur. Codex
n'a pas réalisé lui-même les essais sur appareil physique. L'appareil de référence
annoncé précédemment est un iPhone 18 Pro sous iOS 27.2.1; cette validation ne
certifie pas le minimum provisoire iOS 16.4.

Aucune durée de session, moyenne instrumentée, p95/p99, mémoire, température,
consommation ou durée de recherche de chemin n'a été fournie. Aucune valeur de
ce type n'est inventée ou déduite des 60 FPS observés. La validation porte sur le
terrain temporaire de 1A, pas sur les performances ou la qualité graphique du jeu final.

## Fonctionnalités livrées

- Marche dans huit directions, diagonales normalisées et quatre orientations stables.
- Joystick généreux, amplitude progressive et réglages centralisés; capture hors zone.
- Destination tactile/souris, A*, chemins simplifiés avec balayage de l'empreinte.
- Priorité immédiate au joystick/clavier; nouveau tap remplaçant le trajet.
- Collisions, glissement le long des obstacles et limites de carte.
- Suivi amorti de caméra sur une carte plus grande que l'écran.
- Flèches, WASD, ZQSD; gestion des interruptions et des contacts simultanés.
- Diagnostic consultable directement sur iPhone, sans service distant ni Mac.
- Dessins originaux temporaires, remplaçables sans réécrire les règles.

Les [choix techniques et limites](phase-1a.md) décrivent précisément le périmètre.
Les réglages sont dans `src/content/prototype-settings.ts`.

## Contrôles automatisés

Vérifications initiales le 16 décembre 2026, reprises le 17 décembre après le
correctif de gestes Safari, sur Windows. Les tests ne remplacent
pas la validation physique de Safari et de l'ergonomie.

| Commande ou contrôle | Résultat réel |
|---|---|
| `npm run typecheck` | Succès des deux configurations strictes |
| `npm run lint` | Succès, zéro avertissement autorisé |
| `npm test` | **52 tests réussis**, 4 fichiers, 1,31 s lors du contrôle de la correction caméra |
| `npm run validate:content` | Succès, manifeste vide valide, provenance des dessins en code documentée |
| `npm run build` | Succès, base relative `./` |
| `npm run build:test-path` | Succès, base `/LesAventuresDeMilo/` |
| `npm run validate:dist` | Succès, 4 fichiers par build, références et fichiers privés exclus |
| `npm run test:e2e` | **92 tests réussis**, 2,4 minutes après la correction caméra, aucun ignoré, aucune nouvelle tentative |
| `npm list --depth=0` | Neuf dépendances directes, versions attendues, aucun conflit |
| Remplacement à chaud Vite | Trois cycles, un canvas; écouteurs clavier, touchstart, gesturestart et wheel stables; aucune erreur JavaScript |
| Captures WebKit | Paysage 844 × 390, petit paysage 667 × 375, portrait 390 × 844 inspectés |
| Preview LAN | HTTP 200 via l'adresse IPv4 locale depuis le PC; aucun iPhone impliqué |
| `git diff --check` | Succès |

Versions inchangées : Node **24.21.0**, npm **12.1.0**, Phaser **4.3.0**,
TypeScript **6.0.3**, Vite **8.4.4**, Vitest **5.1.2**, Playwright **1.66.0**,
ESLint **10.17.0**, typescript-eslint **8.76.0**, @eslint/js **10.0.1** et
@types/node **24.19.5**. Aucun ajout de dépendance, aucune installation globale,
aucune modification du lockfile. Pas de nouvel audit de sécurité revendiqué.

Les captures sont locales dans `test-results/phase-1a-*.png`, ignorées par Git;
la prochaine suite Playwright peut les effacer. Les serveurs de vérification ont
été arrêtés après les essais pour libérer les ports.

Les tests unitaires couvrent géométrie et balayage, glissement, passages étroits,
2000 déplacements déterministes sans pénétration, chemins directs et détours,
zone isolée, repli borné, simplification, données invalides, contenu de carte,
huit directions, vitesse à 30/60/90/120/144 Hz, interruption, suivi d'itinéraire,
hystérésis, sensibilité et mesures de performance. Aucun import de Phaser.

Les scénarios navigateur sont exécutés à la racine et sous `/LesAventuresDeMilo/`,
dans Chromium et WebKit mobile. Ils contrôlent également erreurs JavaScript,
console.error, erreurs HTTP, requêtes échouées et requêtes externes. Ils couvrent
le démarrage WebGL, six formats d'écran, rechargement, collisions, navigation,
annulation, caméra, clavier, multitouch, rotation, focus, capture, cycle de page,
interruption de frame, diagnostic et absence de stockage/service worker.

Les deux contacts Chromium sont injectés par CDP. Pour WebKit, Playwright ne
fournit pas de multitouch natif : les événements du second contact sont synthétiques.
Les transitions focus/pagehide/pageshow sont également simulées. La confirmation
des essais manuels par l'utilisateur complète ces tests; elle est consignée séparément
ci-dessus et ne doit pas être attribuée à l'émulation WebKit.

## Correction ciblée de l'initialisation de caméra

Le diagnostic utilisateur décrit un tap demandé à (640, 320), converti en clic
(742, 195) à partir d'une observation initiale `cameraX = -102`, puis enregistré
à (742, 320) après application des bornes. Le personnage atteint la cible reçue :
ce défaut ne justifie pas une modification du pathfinding.

La revue du code Phaser installé confirme que `setDeadzone()` appelé après
`startFollow()` recentre le scroll sans le borner. La première télémétrie est
publiée dans `update()`, avant que le rendu corrige ce scroll. `ready` arrive bien
après le rendu, mais la valeur observée par `tapWorld()` reste périmée jusqu'à la
prochaine publication. Une régression locale capturant les coordonnées à l'instant
de `ready` reproduit exactement **−102 au lieu de 0** avant correction, sur WebKit.

Correction minimale : appeler `setDeadzone()` avant `startFollow()`, qui applique
les bornes dès l'initialisation. Aucun délai d'attente ajouté à `tapWorld()`, aucun
changement des timeouts, du rendu WebGL, des performances ou de la navigation.
Le test de démarrage capture la première observation via `MutationObserver`, sans
attendre une frame qui pourrait masquer le défaut. Le test de détour exige aussi
que la destination enregistrée soit exactement (640, 320), puis conserve son
exigence d'arrivée à moins d'une unité en dix secondes.

Validation ciblée locale : `npm run test:e2e -- --grep "manifeste local|tap contourne" --repeat-each=5`
a réussi **40 exécutions en 1,3 minute** (deux tests, quatre projets navigateur,
cinq répétitions), sans nouvelle tentative automatique. TypeScript, lint, les
52 tests unitaires, les deux builds et les validations contenu/distribution passent.
La suite complète `npm run test:e2e` réussit ensuite **92 tests en 2,4 minutes**,
sans test ignoré ni nouvelle tentative.

Les nouvelles règles d'`AGENTS.md` remplacent l'ancienne instruction de surveillance.
Aucun workflow n'a été surveillé après le push de cette correction, sans fusion
lors de cette intervention. La validation et la fusion ultérieures sont consignées
en tête de ce bilan. Aucun essai iPhone physique réalisé par Codex n'est revendiqué.

## Difficultés corrigées et limites

- Les premières exécutions GitHub Actions ont échoué sur des déplacements dans
  les navigateurs Linux. Les traces Chromium montrent des images espacées
  d'environ 500 ms, susceptibles de déclencher l'arrêt de sécurité à 250 ms.
  Les formes temporaires utilisent désormais les triangles classiques de Phaser
  (`render.sdfShapes: false`), moins coûteux que le SDF activé par défaut en 4.3
  dans l'essai WebGL logiciel local. La CI exécute les navigateurs standard sans
  interface un à la fois. Un essai de forçage OpenGL sous Xvfb n'offrait pas de
  contexte WebGL Chromium sur ce runner et a été retiré.
  Aucun scénario, délai d'assertion, seuil du jeu ou contrôle d'erreur n'est
  assoupli. Après cinq échecs, le job échoue sans poursuivre les scénarios restants;
  une exécution réussie exige toujours les 92 scénarios. Les échecs conservent
  aussi le moteur graphique, l'état du jeu et les mesures disponibles en pièces
  jointes. Les règles de déplacement et la protection Safari restent inchangées.
  Cet ajustement du rendu est postérieur à la validation manuelle utilisateur :
  les captures avant/après ont été comparées sur ordinateur et la suite automatisée
  complète a été relancée. Aucun nouvel essai physique ni relevé iPhone n'est revendiqué.
  Référence : [exécution Playwright en CI](https://playwright.dev/docs/ci).
- Le nettoyage HMR était enregistré deux fois dans le même module : le second
  remplaçait le premier. Il est maintenant regroupé. Les contrôles se détachent
  aussi lors de la destruction complète d'une scène, pas seulement à son arrêt.
  Trois remplacements successifs ont confirmé l'absence d'accumulation d'écouteurs.
- Les tests tactiles ont été corrigés pour relâcher le bon identifiant de contact
  et attendre l'acquisition effective avant de provoquer une perte de capture.
  Un test de nouvelle destination tient compte du mouvement de la caméra pendant
  le geste et exige toujours l'arrivée précise à la destination enregistrée.
- Une exécution concurrente a montré une commande initiale annulée. La revue a
  identifié qu'un événement de reprise sans interruption préalable pouvait effacer
  une nouvelle commande : les reprises sans changement d'état sont désormais
  ignorées, avec test de régression. Le seuil d'interruption n'a pas été augmenté
  et aucun test n'a été désactivé. Un blocage volontaire de 350 ms est aussi testé.
- Vite conserve son avertissement de bloc JavaScript volumineux : **1 574,40 kB
  minifié / 421,69 kB gzip** à la racine, principalement Phaser. Aucun seuil augmenté.
- La navigation est bornée à une grille statique de rectangles. Pas d'obstacles
  mobiles, polygones, interactions ou importeur Tiled. Résolution et passages seront
  réévalués sur les vrais villages; les dimensions actuelles restent provisoires.
- L'affichage et les mesures de ce terrain léger ne valident ni la qualité artistique
  ni la performance des futures ressources, animations et scènes détaillées.

## Fichiers créés et modifiés

Créés (21) :

```text
docs/phase-1a.md
docs/phase-1a-validation.md
src/content/prototype-settings.ts
src/content/maps/movement-test.ts
src/domain/geometry.ts
src/domain/collisions.ts
src/domain/navigation.ts
src/domain/movement.ts
src/domain/joystick.ts
src/game/systems/controls.ts
src/game/rendering/playerView.ts
src/game/scenes/MovementScene.ts
src/platform/performance.ts
src/platform/gameGestures.ts
src/ui/diagnostics.ts
tests/unit/movement.test.ts
tests/unit/navigation.test.ts
tests/unit/performance.test.ts
tests/e2e/fixtures.ts
tests/e2e/movement.spec.ts
tests/e2e/gestures.spec.ts
```

Modifiés (14) :

```text
.github/workflows/ci.yml
AGENTS.md
playwright.config.ts
README.md
ROADMAP.md
TECHNICAL_DESIGN.md
docs/assets.md
index.html
scripts/validate-content.mjs
src/main.ts
src/game/createGame.ts
src/game/scenes/BootScene.ts
src/ui/shell.css
tests/e2e/boot.spec.ts
```

Le workflow est seulement renommé « Qualité »; il découvre les nouveaux tests avec
les commandes existantes. Aucun déploiement ajouté. Le garde-fou des tests navigateur
a été extrait dans une fixture partagée avec les mêmes contrôles stricts.
`AGENTS.md`, `GAME_DESIGN.md`, `ART_DIRECTION.md`, les références artistiques,
`package.json` et `package-lock.json` sont inchangés. Les dossiers de dépendances,
builds, caches et rapports restent ignorés. Aucun autre dépôt modifié.

## Démarrer sur ordinateur

```powershell
cd C:\GitHub\LesAventuresDeMilo
npm run dev
```

Ouvrir `http://127.0.0.1:5173/`. **Mesures** ouvre le panneau et le dessin de
diagnostic. Pour tester exactement les fichiers distribuables :

```powershell
npm run build
npm run preview
```

Ouvrir `http://127.0.0.1:4173/?debug=1`. Fermer le panneau pour mieux voir le terrain;
les mesures continuent. Sans `?debug=1`, les outils techniques sont masqués dans
le build. Recharger replace le personnage au départ; aucune sauvegarde n'existe.

## Procédure manuelle sur ordinateur

1. Vérifier un personnage au cercle « Départ », la mention **Terrain temporaire ·
   phase 1A**, un joystick à gauche et l'absence d'erreur dans la console.
2. Tester les flèches puis WASD et ZQSD. Tenir deux directions à la fois : diagonale
   de même vitesse, quatre orientations distinctes. Relâcher : arrêt immédiat.
3. Cliquer à droite du grand mur visible au départ : le personnage doit le contourner,
   suivre des segments naturels et s'arrêter au point visé. Activer le diagnostic
   pour comparer chemin A* gris et trajet simplifié cyan.
4. Pendant le trajet, poser la souris au centre du joystick : arrêt immédiat même
   dans la zone morte. Déplacer hors du cercle en maintenant le bouton : la capture
   continue. Relâcher hors du cercle : arrêt. Tester aussi l'annulation au clavier
   et le remplacement du trajet par un nouveau clic.
5. Longer et pousser contre les murs, leurs coins, les limites de carte. Les pieds
   jaunes ne doivent pas pénétrer les obstacles roses. Explorer le U au nord-est,
   le passage large au sud et le passage très étroit plus à l'est : le dernier
   doit être infranchissable, même en diagonale.
6. Toucher le bord d'un obstacle : repli proche et repère compréhensible. Près du
   grand rectangle fermé au nord-est, toucher son intérieur : cercle barré et
   « Essaie un autre endroit. », aucun déplacement, aucune pénalité.
7. Explorer jusqu'aux quatre bords. La caméra suit sans saut ni sortie de carte.
   Redimensionner la fenêtre, passer en portrait puis revenir : arrêt et nouveau
   geste nécessaire. Le portrait affiche l'invitation à tourner l'appareil.
8. Pendant une commande tenue ou un trajet, changer de fenêtre/onglet puis revenir.
   Aucun mouvement ne doit reprendre seul. Une touche encore tenue et ses répétitions
   ne doivent pas relancer la marche avant relâchement et nouvel appui. Tester Échap.
9. Ouvrir/fermer **Mesures**, vérifier les couleurs, FPS, p95/p99 et recherches;
   **Recommencer la mesure** remet la session à zéro. Aucun clic sur ces boutons
   ne doit devenir une destination derrière le panneau.

## Accès à l'iPhone sans PWA

Appareil annoncé par l'utilisateur : **iPhone 18 Pro, iOS 27.2.1**. À confirmer
dans le relevé d'essai. Ce téléphone ne certifie pas le minimum provisoire iOS 16.4.

1. Connecter PC et iPhone au même Wi-Fi privé.
2. Arrêter les previews déjà lancées sur 4173, puis exécuter :

   ```powershell
   npm run build
   npm run preview:lan
   ```

3. Dans Safari, ouvrir l'adresse **Network** affichée par Vite, suivie de `/?debug=1`,
   par exemple `http://192.168.1.25:4173/?debug=1` avec l'adresse réelle du PC.
4. Si nécessaire, autoriser Node uniquement sur le réseau privé dans le pare-feu
   Windows. Ne pas configurer de redirection de port, compte ou tunnel. Le serveur
   doit rester actif pendant le test. Arrêter avec `Ctrl+C` à la fin.

## Procédure manuelle sur iPhone

1. Tester les deux orientations paysage : aucun contrôle sous l'encoche, la zone
   système ou les barres Safari. Ouvrir et fermer les barres du navigateur. Le jeu
   doit s'ajuster sans défilement horizontal/vertical de la page.
2. Tenir le téléphone normalement. Essayer le joystick avec le pouce : acquisition
   facile, petits écarts tolérés, vitesse progressive, huit directions. Faire
   osciller doucement le doigt aux frontières : pas de changement graphique incessant.
   Sortir du cercle sans lever le doigt, puis relâcher : capture et arrêt corrects.
3. Garder un doigt sur le joystick et toucher **Test tactile** avec l'autre. Le
   compteur augmente; le joystick garde sa direction. Relâcher seulement le second
   doigt : la marche continue. Relâcher le premier : arrêt. Inverser l'ordre des
   doigts, poser le second dans le joystick puis sur le terrain : aucune prise de
   contrôle ni destination parasite. Ce bouton est uniquement un outil de test.
4. Tester taps libres, détours autour du mur, U, passage étroit et îlot inaccessible.
   Pendant un trajet, poser le doigt au centre du joystick : arrêt immédiat.
   Glisser sur le terrain sans bref tap : pas de destination involontaire.
5. Faire plusieurs doubles taps, appuis longs et gestes à deux doigts sur le terrain.
   Aucun zoom de page, sélection de texte ou défilement. Le panneau de mesures peut
   défiler **à l'intérieur** pour accéder à sa remise à zéro sur petit écran.
6. Pendant une marche puis un trajet automatique : tourner en portrait, revenir;
   changer d'application; verrouiller/déverrouiller; ouvrir/fermer le centre de
   contrôle; changer d'onglet Safari. À chaque retour, le personnage reste arrêté
   jusqu'à une nouvelle commande. Aucun bond de rattrapage ni joystick bloqué.
7. Observer le suivi de caméra, les coins et les limites pendant plusieurs minutes.
   Essayer aussi sans diagnostic (`?debug=1` retiré) pour apprécier l'expérience.
8. Faire un court essai accompagné avec l'enfant : accès au joystick, compréhension
   des destinations refusées, confort du pouce, prévisibilité des directions.
   Noter les réglages à ajuster; ne pas valider les dessins comme assets définitifs.

## Relevé de performance sur l'appareil

Après une quinzaine de secondes de stabilisation, utiliser **Recommencer la mesure**.
Faire un parcours d'au moins deux minutes avec marche, diagonales et recherches
autour des obstacles. Garder le panneau fermé pendant le parcours, puis l'ouvrir
pour relever la moyenne, les FPS récents, p95/p99, frames > 33 ms, maximum et durée
des recherches. Refaire un passage panneau ouvert pour distinguer son coût.
Une capture d'écran système suffit; aucun Mac, export de données ni service distant.

Noter : modèle/iOS/Safari, orientation, économie d'énergie, température ressentie,
durée active, valeurs affichées, à-coups visibles et étapes pour reproduire un défaut.
La cible demeure **60 FPS**, avec mesure réelle et appréciation de fluidité; aucun
seuil d'acceptation statistique additionnel n'a été imposé. Une moyenne correcte
ne suffit pas si les déplacements présentent des à-coups répétés.
Les 600 dernières frames servent aux percentiles; le maximum et la moyenne couvrent
toute la session. Les interruptions de visibilité sont exclues, pas les blocages
survenant pendant une session active. Le navigateur automatisé ne donne pas une
mesure valable du téléphone. **Ce terrain temporaire ne représente pas le jeu final.**

## Correctif du zoom Safari signalé pendant l'essai iPhone

L'utilisateur a constaté un agrandissement commun du titre, du joystick et du
terrain, compatible avec un zoom de page plutôt qu'un zoom de caméra. Le geste
exact n'a pas été reproduit sur un appareil physique par Codex. L'audit a révélé
une couverture incomplète : `touch-action: none` sur le canvas/joystick, mais pas
sur tout `#app`, et absence d'annulation des Touch Events Safari. Le viewport
était déjà correctement dimensionné. Les anciens tests multitouch ne vérifiaient
pas un véritable pincement : leur succès n'excluait donc pas ce défaut.

La règle `touch-action` doit couvrir la surface dès le début du geste; un
`preventDefault()` sur les seuls Pointer Events n'est pas une protection générale
contre les gestes de page. Le correctif combine CSS et écouteurs Touch/Gesture
Events non passifs. Voir [MDN : touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action)
et [Apple : événements Safari](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/HandlingEvents/HandlingEvents.html).

Corrections :

- `src/platform/gameGestures.ts` protège les contacts démarrés dans le jeu, même
  s'ils en sortent ou sont mélangés à des contacts extérieurs. Les gestes Safari
  adressés au document sont couverts pendant une séquence de jeu. Aucune interruption
  de propagation des Pointer Events; les commandes conservent leurs identifiants.
- `src/main.ts` installe ce garde-fou avant le démarrage Phaser et le retire lors
  du remplacement à chaud. Les écouteurs sont explicitement non passifs et ne
  demandent l'annulation que pour les événements annulables.
- `src/ui/shell.css` couvre `#app` entier : canvas, joystick, titre, marges et écran
  portrait. Défilement, sélection, callout, double clic et gestes de zoom sont
  neutralisés dans cette surface. Aucune limitation globale `maximum-scale` ou
  `user-scalable=no` n'est ajoutée au viewport.
- `index.html` place le diagnostic dans un conteneur frère de la surface de jeu :
  défilement interne, boutons natifs, sélection de texte et pincement hors du jeu
  restent disponibles. Un pincement volontaire dans ce panneau peut donc zoomer
  la page. Les réglages Safari et les fonctions d'accessibilité système restent libres.
- `src/ui/diagnostics.ts` et `MovementScene.ts` affichent séparément **Zoom page**
  (`visualViewport.scale`) et **caméra**, facilitant le diagnostic sur l'appareil.
- `tests/e2e/gestures.spec.ts` ajoute six scénarios sur les quatre configurations
  de chemin/navigateur : couverture CSS/viewport, événements Safari, contacts mixtes,
  doubles taps avec navigation native, défilement, pincement et accessibilité extérieure.

Limites des tests : le pincement est natif via CDP dans Chromium, avec un témoin
positif qui zoome hors du jeu. Les Gesture Events Safari sont synthétiques dans
Playwright WebKit; ce moteur ne permet pas de simuler le pincement natif iOS.
La molette WebKit est vérifiée en mode ordinateur, car l'injection mobile n'est
pas disponible. Le port WebKit Windows ne prend pas en charge `overscroll-behavior`;
les tests vérifient donc également l'annulation tactile indépendante de cette CSS.
Aucun de ces résultats automatisés ne constitue un essai physique. L'utilisateur
a ensuite confirmé la réussite des huit scénarios iPhone ci-dessous.

### Nouvelle procédure de validation iPhone

1. Depuis le PC, reconstruire avec `npm run build`, puis lancer `npm run preview:lan`.
   La preview précédente a été arrêtée pour libérer le port des tests. Vérifier que
   l'on consulte bien le build reconstruit, sur le même Wi-Fi privé.
2. Fermer l'ancien onglet agrandi et ouvrir l'adresse Network dans un nouvel onglet
   Safari, avec `/?debug=1`. Si le zoom de page a été modifié dans les réglages Safari,
   le remettre à 100 %. Le correctif prévient les nouveaux gestes; il ne force pas
   la réinitialisation d'un zoom préexistant.
3. Ouvrir **Mesures** : vérifier **Zoom page : 1.00× · caméra : 1.00×**. Fermer le
   panneau pour disposer du terrain entier pendant les essais.
4. Faire des doubles et triples touchers rapides sur le terrain, le joystick, le
   titre et près des marges sûres. Aucun agrandissement du titre ni du joystick,
   aucune interface coupée. Le tap simple doit toujours déplacer le personnage.
5. Pincer/écarter deux doigts sur le terrain. Refaire avec un doigt sur le joystick
   et l'autre sur le terrain, puis sur **Test tactile**. Aucun zoom; le joystick
   garde son propriétaire et s'arrête au relâchement. Vérifier les deux ordres de
   relâchement et le compteur du second contact.
6. Maintenir puis faire glisser un doigt hors du joystick; relâcher. Tester aussi
   un appui long sur le titre/terrain, un glissement du terrain et les deux paysages.
   Aucun défilement de page, sélection, menu contextuel ou déplacement bloqué.
7. Passer en portrait, revenir en paysage, masquer/afficher les barres Safari et
   changer d'application puis revenir. Refaire un double tap et un pincement.
   Rouvrir **Mesures** et confirmer les deux valeurs à 1.00×.
8. Vérifier séparément que le panneau de diagnostic défile et que ses boutons
   restent utilisables. Le zoom volontaire hors de la surface de jeu reste autorisé.
   Après cet essai d'accessibilité, revenir à un nouvel onglet à l'échelle normale.

Si le défaut réapparaît, relever les deux valeurs de zoom, la zone de départ de
chaque doigt et le geste effectué. Ces observations permettront de distinguer un
zoom de page, un réglage de navigateur et un problème de caméra sans débogueur Mac.

## État de l'acceptation

| Critère | État |
|---|---|
| Huit directions, quatre orientations, vitesse normalisée indépendante de 30 à 144 Hz | Vérifié automatiquement |
| Joystick réglable, priorité manuelle, cheminement et collisions de l'empreinte | Tests automatisés réussis; essais manuels validés par l'utilisateur |
| A*, simplification praticable, repli proche et cible inaccessible | Vérifié automatiquement |
| Caméra, redimensionnement, clavier, arrêt après interruption | Tests automatisés et manuels validés |
| Séparation des modules, absence de dépendance nouvelle, graphismes remplaçables | Implémenté et revu |
| Diagnostic FPS, géométrie et chemins, consultation sans Mac | Vérifié en navigateur; essais iPhone confirmés, sans relevé instrumenté détaillé fourni |
| Build portable, contrôles stricts et tests locaux | Réussis |
| Confort d'un enfant de six ans et objectif 60 FPS sur iPhone réel | Essai réussi avec Milo et 60 FPS observés, rapportés par l'utilisateur |
| Correctif du zoom Safari | Huit scénarios manuels validés par l'utilisateur, régressions automatisées réussies |
| GitHub Actions avant fusion | Push et PR réussis sur `c0bfffa`, vérification ponctuelle |
| GitHub Actions après fusion | Non consultée; vérification laissée à l'utilisateur |

Les critères de phase 1A sont validés par l'utilisateur, avec les limites de mesure
précisées ci-dessus. La phase 1A est intégrée à main. Le plan de 1B est autorisé;
sa production et son implémentation nécessitent une nouvelle approbation.
