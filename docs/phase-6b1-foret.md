# Phase 6B.1 — Forêt des Érables

## Validation en paysage

Le mode debug utilise la sauvegarde locale habituelle. Les coups, gains, durées et défis y sont persistants. Une copie préalable est possible dans **Profil de Milo → Paramètres → Exporter ma partie**.

1. Ouvrir le village avec `?debug=1`. Si nécessaire, rencontrer Za pour la hache et Jo pour la pioche. Dans **Mesures**, choisir **Forêt des Érables**. Depuis la clairière technique, revenir d’abord au village.
2. Masquer les mesures. À l’entrée sud, toucher l’érable à gauche ou le rocher à droite, puis utiliser l’outil. Vérifier les animations, le nombre de coups, le sac et la repousse. Les étincelles indiquent un défi. Quitter un défi, recharger la page avec le même paramètre, le reprendre et vérifier le gain unique.
3. Utiliser le joystick et toucher le sol. Depuis **Mesures → Marcher vers…**, sélectionner un repère pour faire marcher Milo. Un déplacement manuel interrompt le trajet. Vérifier les deux ponts, les berges, le passage sous l’arche et la profondeur devant et derrière les arbres.
4. Relever sur iPhone les FPS, les pics de durée d’image, la navigation et la durée de transition. Revenir au village, vérifier le lieu de départ et les gains. Refaire un aller-retour pour comparer les textures. Ouvrir le jeu sans paramètre pour vérifier l’absence d’accès en mode normal.

## Carte et contenu

La forêt occupe 144 × 100 tuiles de 32 px, soit 4 608 × 3 200 px. La composition reprend la maquette `references/cartes/01-foret.png`. Le campement et l’étang se trouvent au sud-ouest, l’observatoire à l’ouest, le cercle des érables au centre et les deux grottes au nord. Les ponts traversent la rivière vers les ruines et le tronc creux à l’est. Les grottes et l’observatoire sont des repères extérieurs. Les cascades utilisent une phase statique provisoire. Aucun personnage, compagnon ou déblocage narratif supplémentaire.

Les 21 PNG ajoutés sous `public/assets/forest` proviennent du kit approuvé. Les chemins sources sont dans le manifeste. Les familles 03, 05, 10, 11, 19 et 22 fournissent les décors individuels et la structure. La planche 07 fournit la cascade. Le terrain, l’eau, les ponts, les arbres, les outils et la planche de sous-bois sont réutilisés. La scène écarte les décors statiques hors champ et libère les textures propres à la forêt au départ.

## Persistance

Les 15 sites exploitables définis dans `src/content/maps/forest.ts` utilisent les règles existantes de la hache et de la pioche, y compris le tirage pédagogique, les récompenses et les délais de renouvellement. Les autres arbres forment le décor. Les identifiants `forest.*` sont indépendants des coordonnées et des sites du village.

La zone et le retour restent locaux dans `zone.v1`. Revenir au village pour exporter. Les fichiers v1 antérieurs sans état forestier sont acceptés. Dès la première visite, les tirages, défis en attente et récoltes forestières font partie du fichier de partie. Les versions antérieures du jeu peuvent refuser ces nouveaux identifiants.

## Contrôles locaux

Les tests ciblés couvrent la navigation vers les repères et les sites, les limites de la rivière, la reprise locale, les archives et la non-duplication des gains. Les parcours Chromium couvrent la forêt et la clairière technique. La fluidité et l’ergonomie restent à confirmer sur un iPhone physique.
