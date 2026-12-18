# Les aventures de Milo — dix PNJ
Kit **candidat** pour intégration après validation visuelle. Ne contient aucune photo familiale originale. Ne remplace pas le Milo existant.

## Production
- 10 spritesheets PNG RGBA, 10 portraits PNG RGB 256 × 256 sur fond crème. Toutes les ressources sont listées dans manifest.json. Le dossier references contient seulement les trois planches de concepts et ne doit pas être publié.
- Cellules fixes 112 × 104, point d'ancrage provisoire (56,96) en pixels; origine Phaser normalisée (0.5,96/104). Ne pas réutiliser aveuglément les dimensions 80 × 80 de Milo.
- Ordre des rangées sud/est/nord/ouest. Les indices exacts de chaque animation sont fournis dans manifest.json (index 0-based). Flo et Gisèle ont 9 colonnes = 2 poses attente + 7 marche par direction; les 8 autres 10 colonnes = 2 + 8. Ne pas inventer la pose manquante ni imposer 10 colonnes à tous.
- Hauteurs cibles : Flo/Za 80, Gisèle/Mathi/Maxou 84, Pierre/Denis/Sophie/Émilie/Jo 88, Milo actuel 64. Vérifier dans le moteur. Portraits extraits des planches validées, fond opaque crème volontaire.
- Suggestions de cadence : marche 10 FPS, attente 2 FPS, ajustables après essai. Chaque image est une pose issue d'une planche générée puis découpée, alpha seuillé et normalisée à échelle constante par personnage. Les cycles peuvent encore avoir des répétitions et du glissement de pied; ils ne sont pas déclarés définitifs.
- Conserver le mouvement, la caméra et le pathfinding de Milo. Prévoir les animations et déplacements des PNJ via définitions de données indépendantes, sans imposer de collisions hautes. Ne pas créer de mécaniques éducatives ni dialogues complexes sans demande.
- Vérifications faites ici : nombre de fichiers, dimensions, marges transparentes, ancrage vertical, indices et SHA-256. Aucun essai Phaser ni iPhone. Visualiser les cycles en moteur avant validation; signaler les anomalies, ne pas refaire inutilement les sprites déjà acceptés.

## Jo
Collectionneur de trésors et spécialiste des échanges rares. Les mécanismes d’échange, les prix et les récompenses sont hors périmètre de la première intégration; son rôle est une donnée descriptive uniquement. Le kit v2 remplace le kit v1 de neuf PNJ; les fichiers précédents sont inchangés.
