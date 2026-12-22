# Phase 6B.2 — Berges de la rivière

L’utilisateur a confirmé la validation physique de la phase 6B.2 sur iPhone. Aucun relevé chiffré de performance n’a été communiqué.

## Essai sur iPhone en paysage

Le mode debug utilise la même partie locale. Pour garder un état de référence, exporter la partie depuis le profil avant l’essai.

1. Ouvrir le village avec `?debug=1`. Si nécessaire, retourner au village depuis la forêt ou la clairière. Récupérer la hache auprès de Za et la pioche auprès de Jo.
2. Dans **Mesures**, choisir **Berges de la rivière**. Masquer le panneau pour explorer la plage au joystick et au toucher. Un érable exploitable se trouve à gauche du départ et un rocher un peu plus haut.
3. Utiliser un outil trois fois. Au dernier coup, quitter le défi. Vérifier que le sac reste inchangé et que le défi reprend après rechargement. Le réussir et vérifier le gain unique. Les dix sites des berges imposent ce contrôle à chaque récolte.
4. Dans **Mesures → Marcher vers…**, essayer les deux quais, le moulin, la grande cascade, le pont nord, la grotte, l’îlot, le campement et les rapides. Le joystick interrompt le trajet. Vérifier les garde-corps, les bords de l’eau, le passage devant et derrière les arbres et la lisibilité des sentiers.
5. Observer les animations et relever les FPS, les durées d’image, la navigation, les textures et le temps de transition après plusieurs visites. Revenir au village pour exporter puis réimporter. Vérifier la progression et les défis. Ouvrir le jeu sans paramètre pour confirmer l’absence d’accès anticipé.

## Carte et ressources

La carte de 96 × 100 tuiles (3 072 × 3 200 px) reprend la composition de `references/cartes/02-berges.png`. Les limites de l’eau, les deux ponts et les deux tabliers de quai déterminent les obstacles et les chemins. Les emplacements `banks.west` et `banks.east` associent chacun un point d’appui accessible et une cible dans l’eau pour la future pêche. Aucun poisson, personnage ou mécanisme de pêche n’est ajouté.

Le kit 6B.0 fournit le moulin 12, la première cellule de la roue 13, le bois 08 et le sable 06. L’atlas de plage contient quatre variantes de sable et deux séries de quatorze raccords issues des transitions du village. Chaque quai utilise un tablier de six tuiles assemblé à pas régulier et des poteaux séparés. La roue reste fixe en raison des variations de supports entre les images du kit. La grotte et le moulin sont des décors extérieurs.

La planche 07 déjà installée fournit quatre phases de chute et d’écume. Un seul minuteur de scène cadence les changements de phase à 8 images par seconde pour les couches visibles. Le terrain, les arbres, les ponts et les accessoires de forêt existants sont partagés. Les cinq nouveaux PNG sont chargés avec la zone puis libérés à la sortie.

## Sauvegarde

La position de test et le point de retour restent locaux. L’export portable depuis le village inclut les récoltes et tickets des berges. Les anciennes archives sans visite des berges ou de la forêt restent acceptées. Pour chaque zone visitée, les indicateurs de défi doivent être complets. Les sites des berges refusent un indicateur désactivé à l’import. Les anciennes versions du jeu peuvent refuser les nouveaux identifiants.
