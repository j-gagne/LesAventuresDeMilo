# Ressources de production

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
