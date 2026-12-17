# Milo — animations de marche v2

La marche v2 est définitive et validée en jeu dans les quatre directions. Voir [le bilan](../../../docs/phase-1b1.md).

- PNG RGBA, 800 × 320 px ; grille 10 colonnes × 4 lignes.
- Chaque cellule : 80 × 80 px, sans marge ni espacement.
- Deux poses idle de la v2 (colonnes 0–1) puis huit poses walk (colonnes 2–9).
- Ordre de lecture : gauche à droite, haut en bas, indices Phaser à partir de 0.
- Cadence de référence : 10 fps (100 ms/frame), boucle infinie. Ajuster seulement si nécessaire après test avec la vitesse de déplacement.
- Les GIF sont uniquement des aperçus de diagnostic (fond et ligne de sol ajoutés), pas des assets du jeu.

Direction | Idle | Walk
south (face) | 0, 1 | 2–9
east (droite) | 10, 11 | 12–19
north (dos) | 20, 21 | 22–29
west (gauche) | 30, 31 | 32–39

Le spritesheet est la source principale. Les 40 PNG individuels reproduisent exactement ses cellules.
Le profil droit validé est conservé ; le profil gauche est son miroir. Les couleurs des poses idle diffèrent de celles de la première planche. Le jeu utilise donc la texture originale pour l’attente.
Vérifier dans Phaser la nouvelle disposition, les références de frames, le point d'ancrage, la synchronisation marche/déplacement et l'absence de redémarrages de l'animation.
Ne pas modifier le pathfinding ni les autres fonctionnalités. Ne pas introduire de moteur d'animation squelettique.
