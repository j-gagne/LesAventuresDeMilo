# Phase 1A — déplacements, contrôles et caméra

Périmètre autorisé : terrain technique, huit directions manuelles, quatre
orientations graphiques, navigation, collisions statiques, caméra, diagnostics.
Aucune interaction, mission, activité, sauvegarde, PWA, production artistique,
infrastructure de déploiement ou nouvelle dépendance.

## Séparation des responsabilités

| Module | Responsabilité |
|---|---|
| `content/maps/movement-test.ts` | Carte technique, départ et obstacles à identifiants stables |
| `content/prototype-settings.ts` | Vitesse, empreinte, navigation, caméra, joystick, tolérance des taps |
| `domain/geometry.ts` | Types de points, rectangles et carte normalisée |
| `domain/collisions.ts` | Empreinte rectangulaire, balayage continu et glissement contre des rectangles statiques |
| `domain/navigation.ts` | A*, composantes accessibles, cible de repli bornée et simplification |
| `domain/movement.ts` | État de déplacement, pas fixe, priorité manuelle et orientation avec hystérésis |
| `domain/joystick.ts` | Zone morte, amplitude, huit secteurs avec hystérésis |
| `game/systems/controls.ts` | Pointer Events, propriétaire tactile, clavier, interruptions |
| `game/rendering/playerView.ts` | Dessins temporaires remplaçables, ancrage aux pieds et orientations |
| `game/scenes/MovementScene.ts` | Assemblage, coordonnées écran/monde, caméra et dessin du diagnostic |
| `platform/performance.ts`, `ui/diagnostics.ts` | Mesures en mémoire et consultation facultative sur téléphone |
| `platform/gameGestures.ts` | Prévention des gestes natifs limitée aux contacts issus de la surface de jeu |

Les règles pures n'importent ni Phaser, ni DOM, ni ressources. Les commandes
`manual`, `destination`, `cancel` sont des callbacks typés; aucun bus d'événements,
ECS, conteneur d'injection ou interface vide. Le rendu lit l'état de déplacement.
Les attributs DOM d'observation facilitent les tests sans exposer une API permettant
de téléporter le personnage ou contourner les règles.

## Carte, collisions et navigation

Le terrain fait provisoirement 2400 × 1600 unités avec 15 obstacles. La grille de
navigation de 32 unités est indépendante des tuiles artistiques. L'empreinte aux
pieds fait provisoirement 24 × 16 unités. Ces chiffres sont des réglages techniques,
pas des engagements graphiques. La zone contient un mur, un U, un îlot fermé,
un passage praticable et un passage trop étroit pour le personnage.

Le balayage agrandit les obstacles de la demi-empreinte et vérifie le segment du
centre du personnage. Il empêche de franchir un mur entre deux frames et permet
le glissement manuel. Le module ne gère que des rectangles statiques sans rotation,
ni masse, forces, pentes, collisions entre personnages ou moteur physique générique.

A* parcourt huit voisins, avec coût diagonal euclidien et interdiction de couper
un coin bloqué. Les arêtes praticables et composantes connexes sont préparées une
fois pour cette carte statique. Une file à priorité binaire borne le travail de
recherche; la construction refuse plus de 20 000 cellules techniques. En terrain
libre, un segment direct suffit. Sinon les points intermédiaires sont éliminés
uniquement si le segment restant est praticable pour **toute** l'empreinte.
Le suivi des segments utilise des angles libres : le trajet automatique n'est pas
contraint à huit directions, même si le joystick et le clavier le sont.

Une cible bloquée est ajustée vers un point accessible à 72 unités au maximum,
avec repère et « Je peux aller ici. ». Sans repli proche, le joueur reste arrêté;
une croix dans un cercle et « Essaie un autre endroit. » signalent le refus.
Aucune pénalité ni erreur technique. Un nouveau tap remplace le trajet précédent.
`Navigation.findPath` accepte des positions; une future approche d'objet pourra
l'utiliser après détermination d'un point à portée. Aucun objet interactif ni
calcul de portée d'interaction n'est implémenté.

Limite assumée : une grille peut sous-représenter un passage praticable plus fin
que sa résolution ou mal aligné. Le déplacement manuel utilise la géométrie exacte.
Les prochains villages devront valider leur géométrie et leur résolution de grille;
on ne promet pas une navigation universelle sur des cartes arbitraires.

Tiled reste pertinent pour éditer couches, collisions et objets de villages plus
détaillés. Il n'apporte pas de bénéfice indispensable au terrain technique actuel.
Un futur adaptateur pourra lire une couche d'objets rectangulaires Tiled et produire
`World`; le rendu des tilemaps restera distinct. Polygones, obstacles mobiles et
édition dynamique ne sont pas pris en charge prématurément.

## Temps, commandes et caméra

La simulation avance à pas fixe de 1/60 s, avec interpolation du rendu. La vitesse
est exprimée en unités par seconde; les diagonales sont normalisées. Au plus six
pas sont rattrapés par frame pour éviter une spirale de rattrapage. Une interruption
de plus de 250 ms annule les commandes. En cas de blocage important, la sécurité
prime donc sur le rattrapage exact du temps écoulé.

Le joystick DOM de 132 px a une zone morte de 16 %, une amplitude progressive,
une capture de pointeur et un propriétaire unique. Son diamètre, ses marges, sa
sensibilité, sa transparence et son hystérésis se règlent dans le contenu technique.
Un deuxième contact ne peut pas voler ou relâcher le joystick. Le bouton de test
tactile sert exclusivement au diagnostic : aucune interaction de gameplay.
Poser un doigt au centre du joystick annule déjà l'automatisme. Les touches
fléchées, WASD et ZQSD sont prises en charge; Échap arrête le mouvement.

Annulation sur pointercancel, perte de capture, focus, visibilité, pagehide/pageshow,
resize, changement d'orientation et variation du viewport visuel. Les touches
répétées après une interruption ne réactivent pas un déplacement. Les commandes
restent bloquées tant qu'une cause de suspension subsiste. Les gestes de jeu ne
défilent pas la page, ne sélectionnent pas le texte et ne zooment pas le navigateur.
La protection couvre `#app` entier, y compris titre, marges sûres et invitation
en portrait : `touch-action: none`, sélection et callout désactivés, débordement
contenu. Un complément Safari annule les Touch Events et Gesture Events annulables
avec des écouteurs non passifs en capture. Les écouteurs documentaires filtrent
la cible et l'origine des contacts; un contact de jeu mélangé à un contact extérieur
reste protégé. Ils n'arrêtent pas la propagation des Pointer Events des commandes.
L'abandon et le remplacement à chaud retirent les écouteurs via AbortController.

Le panneau technique et ses boutons sont frères de `#app`, dans `#diagnostics-ui`;
ils conservent clics tactiles, défilement interne et zoom hors du jeu. Le viewport
reste `width=device-width, initial-scale=1, viewport-fit=cover`, sans interdiction
globale de zoom. Les raccourcis et réglages d'accessibilité du navigateur ne sont
pas neutralisés. Le correctif ne réinitialise pas un zoom de page préexistant.

La caméra Phaser suit le rendu avec amortissement et une petite zone morte, bornée
par la carte. Zoom et paramètres de suivi sont ajustables. Le canvas suit le viewport
CSS; aucune résolution artistique finale n'est fixée. Les zones sûres s'appliquent
aux commandes et à l'affichage. Le portrait suspend le jeu sans dépendre d'une API
de verrouillage de l'orientation.

## Diagnostic et performance

Actif en développement via **Mesures**, et sur un build en ajoutant `?debug=1`.
Le panneau distingue **Zoom page** (`visualViewport.scale`) et **caméra** (Phaser),
pour aider à diagnostiquer un agrandissement sur iPhone sans débogueur distant.
Afficher/masquer le panneau active/masque aussi empreinte, obstacles et chemins.
Les mesures continuent lorsque le panneau est fermé pour réduire le coût du dessin.
La mémoire est bornée aux 600 derniers intervalles de frames pour FPS récents,
p95/p99. Moyenne, durée active, nombre de frames longues et maximum couvrent la
session depuis sa remise à zéro. Navigation : durée de la dernière recherche et
maximum de session, simplification comprise. Aucune exportation ou persistance.

Les intervalles sont issus de `performance.now()`, pas du delta lissé de Phaser.
Les pauses de visibilité/focus sont exclues; les à-coups pendant l'activité restent
mesurés, même lorsqu'ils conduisent à une annulation de mouvement. Le panneau a
lui-même un coût, et ces chiffres ne mesurent ni temps GPU ni mémoire Safari.
L'utilisateur a validé les essais physiques et rapporté une fluidité observée de
60 FPS le 17 décembre 2026, sans fournir de percentiles, durée ou autre mesure
instrumentée détaillée. Ce terrain léger **ne représente pas
les performances du jeu final**, des atlas, animations, décors ou effets futurs.

La procédure et le statut réel des essais sont dans [le bilan de validation](phase-1a-validation.md).
