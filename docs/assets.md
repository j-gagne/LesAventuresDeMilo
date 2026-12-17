# Ressources de production

## Milo — phase 1B.1

La marche utilise la planche v2 de `art/source/milo` et l’attente conserve la planche originale de `art/incoming/milo`. Les deux PNG sont distribués sans retouche. Voir [le bilan](phase-1b1.md).
Les sections suivantes décrivent notamment l'historique des phases 0 et 1A.

`docs/references/` contient les concepts artistiques officiels. Ils ne sont ni des
sprites, ni des atlas, ni des fichiers à distribuer avec le jeu. Aucun découpage
automatique n'est autorisé sans validation. Aucune photo source de Milo ne doit
entrer dans Git ou dans les fichiers publics.

La phase 0 ne produit aucun asset de jeu. `public/assets/manifest.json` contient
une version de schéma et une liste vide. Le fond et les textes de l'écran technique
ne constituent pas une direction artistique de remplacement.

Pour chaque ressource future, le manifeste devra contenir :

- `id` : identifiant stable en minuscules, chiffres, points, tirets ou soulignements;
- `path` : chemin du fichier relatif à `public/assets/`;
- `author` : créateur ou détenteur identifié;
- `license` : licence compatible ou mention de création originale autorisée;
- `source` : provenance vérifiable ou description de la création originale.

`npm run validate:content` contrôle la structure, les doublons, l'existence des
fichiers et la présence d'une provenance pour chaque fichier distribué.
La compatibilité juridique des licences et la qualité artistique nécessitent une
revue humaine : le script ne prétend pas les prouver.

En phase 1B, déterminer ensemble les outils de production, les éventuelles générations
séparées et les retouches nécessaires. Documenter alors les dimensions, ancrages aux
pieds, orientations, cadence et conventions d'animation. Les couches de vêtements
et accessoires devront s'aligner sur les mêmes frames. Aucune dimension n'est figée ici.
Tiled ou un autre éditeur de cartes sera évalué lors de la préparation des villages.

## Provenance des dessins temporaires de phase 1A

Les formes du terrain dans `src/game/scenes/MovementScene.ts` et les quatre
orientations du personnage dans `src/game/rendering/playerView.ts` sont des dessins
géométriques originaux produits en code pour ce prototype, par Codex à la demande
de l'utilisateur. Aucun fichier externe, photo, logo, dessin commercial ou extrait
des références n'est utilisé. Ils sont identifiés à l'écran comme temporaires.
Ils ne constituent ni des ressources validées de 1B ni une nouvelle direction artistique.

Les textures sont créées en mémoire. Le manifeste de **fichiers** de production
reste donc vide; cette section consigne leur provenance. Le remplacement du rendu
et des textures ne doit pas modifier la logique de déplacement ni l'empreinte
physique, qui se règle séparément des dimensions graphiques.
