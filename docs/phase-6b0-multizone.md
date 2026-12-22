# Phase 6B.0 — Fondation multizone

Le Village des Érables conserve ses 120 × 80 tuiles de 32 px. La clairière de 64 × 44 tuiles est un terrain d’essai accessible uniquement avec `?debug=1`. Elle ne figure ni sur la carte ni dans les missions. Les accès narratifs restent fermés.

## Essai sur iPhone en paysage

1. Ouvrir le jeu sans paramètre. Vérifier le profil, la carte, le carnet, les dialogues, la maison et les contrôles habituels. Pour garder une copie personnelle, utiliser **Profil → Paramètres → Exporter ma partie**.
2. Sur la même origine, ouvrir le jeu avec `?debug=1`. Sortir de la maison et fermer les dialogues. Se déplacer jusqu’à un repère du village, puis toucher **Tester le sous-bois** dans le panneau **Mesures**. Le bouton **Mesures** masque ou rouvre ce panneau.
3. Observer le fondu et masquer les mesures pour voir le décor. Marcher au joystick vers le rocher au sud du départ. Toucher le sol derrière un obstacle pour le contourner. Vérifier la superposition de Milo avec un arbre, la lisibilité des plantes et le suivi de la caméra jusqu’aux bords.
4. S’arrêter, puis recharger la page en conservant `?debug=1`. Milo doit retrouver sa position dans la clairière. Rouvrir **Mesures** et toucher **Retour au village**. Vérifier le repère de départ, le sac, les défis et les missions. Refaire quelques allers-retours pour détecter les ralentissements, les commandes en double ou une croissance du nombre de textures.
5. Relever le modèle d’iPhone, la version d’iOS, les FPS récents, les p95/p99, le temps de transition et les textures au même endroit après chaque retour. L’objectif est de s’approcher de 60 FPS sur l’appareil. La validation physique reste à faire.

Le mode debug partage la partie locale du jeu. La clairière n’a ni PNJ, ni collecte, ni récompenses. Les minuteries de jeu du village sont suspendues pendant la visite. Revenir au village pour accéder à son interface et exporter la partie.

## Fonctionnement

- `src/game/zones.ts` décrit les cartes, leur rendu, les habitants, les collectes, les ressources et les sorties techniques. Le chargeur conserve Milo et les textures communes, puis précharge les éléments manquants. Une erreur de chargement avant le passage laisse le terrain courant disponible.
- `MovementScene` redémarre après le fondu. La scène sortante libère ses contrôles, ses interfaces, ses animations de PNJ et ses textures spécifiques. Une seule zone extérieure possède des acteurs et une grille de navigation actifs. La caméra écarte les tuiles et décors statiques hors champ. Les scintillements hors champ sont suspendus.
- En debug, la clé locale IndexedDB `zone.v1` enregistre l’identifiant de zone, les coordonnées, la direction et le point de retour au village. Les écritures passent par la file de sauvegarde lors des transitions, des arrêts, des interruptions et périodiquement en mouvement. Les collisions et les bornes sont revérifiées à la reprise. Un point invalide ramène au départ de la zone.
- Le mode normal conserve le démarrage de 6A. Les exports portables v1 restent inchangés et décrivent le village et sa maison. Ils n’incluent aucun accès de test. Une importation, une restauration ou une nouvelle partie efface le point technique dans la même transaction. La position de l’import a priorité.
- **Mesures** affiche la zone, le temps du passage, les objets actifs et visibles, les recherches de chemin et les textures. L’estimation RGBA additionne largeur × hauteur × 4 par texture. Elle exclut les autres allocations du navigateur et du GPU.

## Ressources et limites

Le seul ajout graphique public est `assets/sous-bois.png`, copie à l’identique de `normalises/planches/01.png` du kit approuvé `Milo-6B0-Ressources.zip`. La planche RGBA de 768 × 512 px contient 6 × 4 cellules de 128 px, ancrées en (64, 120), avec filtrage au plus proche voisin. Les nouveaux décors sont statiques. Les arbres et rochers réutilisent les ancrages et les empreintes du village. Les maquettes, les sources HD, les images individuelles et les modules candidats restent hors du dépôt.

La région prévue totalise 57 600 tuiles, soit six villages. Le village sera complété successivement par la forêt (144 × 100), les berges (96 × 100), la prairie (150 × 80), les ruines (102 × 80) et le sanctuaire (80 × 48). La clairière technique est exclue de ce total. La réalisation des zones attend la validation de la fondation.
