# Les aventures de Milo — extension graphique des Érables

Kit de calibration : **69 PNG candidats** (53 sprites isolés sur fond transparent + 16 tuiles opaques 32 × 32). Ces fichiers proviennent des six planches de concepts approuvées. Les dimensions et ancrages sont proposés pour un Milo de 64 px de hauteur visible. Ceci n'est ni une carte jouable ni une modification du dépôt.

| Dossier | PNG candidats |
|---|---:|
| vegetation | 9 |
| mobilier | 12 |
| riviere (objets + tuiles) | 21 |
| batiments | 5 |
| jardin | 22 |
| Total | 69 |

Le jardin inclut les concombres, les haricots verts (fèves) et les brocolis, chacun en deux états (jeune et mûr).

## Usage dans Codex

- Vérifier la branche et la feuille de route avant toute intégration. Ne pas supposer que la phase suivante porte le numéro indiqué dans la version technique du manifeste.
- Les fichiers de production candidats sont **uniquement ceux listés dans `manifest.json`**. Les planches sources, les 9 échantillons de rivière originaux et les aperçus sont des références seulement : ne pas les publier dans les distributions.
- Conserver le Milo actuel, ses animations, l'érable d'automne, la maison au toit vert et le terrain existant. Les anciennes ressources utilisées dans la composition ne sont pas dupliquées dans le kit.
- Conserver le filtrage nearest et le monde à tuiles de 32 px. Les PNG de sprites sont déjà dimensionnés, avec 2 px transparents aux bords, et les ancres `anchorPx` en pixels sont provisoires. Convertir en coordonnées normalisées si nécessaire. Ne pas faire collisionner les hauteurs des arbres/toits avec Milo.
- Établir des empreintes au sol, zones de portes, superposition et profondeur à partir du rendu réel. Les clôtures ne constituent pas encore un système modulaire garanti; les deux états du coffre nécessitent un contrôle d'alignement. Le coffre spécial n'a pas d'état ouvert fourni.
- La rivière reprend le bleu des concepts, avec des rives SABLEUSES SIMPLIFIÉES produites pour un raccord de textures. Les bits NW=1, NE=2, SE=4, SW=8 indiquent l'eau aux coins. 0 = herbe existante; 15 = eau (2 variantes); 1–14 = water-edge.01 à .14. Ne pas adjacencier directement un bord de terre à un bord d'eau sans transition appropriée; la composition de démonstration utilise une rive d'herbe, sauf l'approche illustrative du pont.
- L'eau, le jardin, les coffres, commerces et autres éléments sont des visuels statiques; aucune animation d'eau, mécanique de culture, récolte, interaction, entrée de bâtiment ni économie n'est incluse.
- Test de traversée du pont, fermeture des clôtures, collisions et pathfinding à effectuer dans Phaser avant validation, puis essai vrai iPhone. Contrôler aussi la taille des textures et les performances après intégration.
- La composition `previews/village-composition.png` est une proposition visuelle à partir de PNG réels, pas une carte Tiled à importer. Elle utilise une version antérieure de Milo uniquement comme repère d'échelle. Elle ne définit pas la disposition finale.
- Les cinq planches dans `previews/` permettent de contrôler les ressources et leurs dimensions réelles.

## Validation hors moteur

Tous les PNG du manifeste existent, leurs tailles concordent avec les entrées, leurs SHA-256 sont vérifiables. Les 53 sprites ont des bords transparents; les 16 tuiles font 32 × 32. Les 212 comparaisons de bords compatibles des tuiles de rivière et variantes d'herbe de calibration ont un écart maximal de 0 sur les canaux RGB. Le découpage, le seuillage alpha et le redimensionnement ont été réalisés pour produire des candidats utilisables. Vérifier visuellement le rendu final dans le moteur; aucune validation Phaser/iPhone n'a été faite ici.
