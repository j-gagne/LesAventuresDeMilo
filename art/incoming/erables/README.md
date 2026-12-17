# Village des Érables — kit de calibration 1B.2
Ce kit est destiné à une intégration de validation, pas au village complet.
- Terrain : 4 variantes herbe, 3 terre, 14 transitions (12 habituelles + 2 diagonales). Toutes 32×32 PNG. Les transitions utilisent les bits NW=1, NE=2, SE=4, SW=8; bit 1 = terre. Les codes 0 et 15 sont les tuiles unies.
- Atlas 224×96 sans marge : ordre ligne par ligne dans manifest.json. Préférer les PNG individuels ou reconstruire un atlas avec marge/extrusion si nécessaire.
- Décors : huit PNG RGBA de 32×32, extraits de la maquette. Les masques sont approximatifs, à inspecter dans le moteur; décorations non bloquantes pour le prototype.
- Érable : 365×384. Maison : 290×320 (toit vert, cheminée brune). Dimensions après recadrage alpha et redimensionnement proportionnel. Leur petites zones de verdure et la fumée de la cheminée sont intégrées à l'image; aucun mouvement ni ombre séparée n'est fourni.
- Les points de contact proposés dans le manifeste sont des hypothèses pour calibrer la profondeur. Les collisions et les points d'entrée ne sont pas fournis : utiliser les pieds du tronc et le rectangle de la maison avec les systèmes déjà validés.
- La scène d'aperçu est une composition PNG, pas une capture de Phaser. Milo provient du ZIP de référence de la conversation et non d'une lecture de la branche Git actuelle. Ne pas remplacer le personnage intégré. Pas de changement de vitesse, caméra, navigation ou taille physique sans validation.
- Les sources sont les trois images générées et approuvées de la conversation : Pixel-Art Cottage Tileset and Autumn Scene.png, Cozy Cottage with Green Roof.png, Autumn Maple Tree Pixel Sprite.png. Le traitement a normalisé les textures et construit les transitions à partir des pixels extraits; les objets sont redimensionnés, sans redessin.
- Les répétitions de texture et le rendu réel à l'échelle iPhone restent à évaluer. Aucune promesse de performance.
