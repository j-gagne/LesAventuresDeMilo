# Phase 6B.5 — Sanctuaire secret

Cette carte de 80 × 48 tuiles de 32 px reprend la composition de la maquette `references/cartes/05-sanctuaire.png`. L’arche fleurie mène aux cascades à l’ouest. Deux ponts permettent de faire le tour du bassin. Le grand arbre domine la rive nord. Le cercle de pierres et la caverne lumineuse occupent l’est. La caverne reste un décor extérieur. L’espace réservé au sud-est reste libre, sans objet, indice ni déclencheur. Aucun personnage, animal ou événement narratif ajouté.

## Essai sur iPhone en paysage

L’utilisateur a confirmé la validation physique de la phase 6B.5 sur iPhone. Le mode debug utilise la sauvegarde locale. Une exportation préalable est possible dans **Profil → Paramètres** au village.

1. Ouvrir le jeu avec `?debug=1`. Revenir au village si nécessaire. Choisir **Mesures → Sanctuaire secret**, puis masquer le panneau.
2. Toucher l’érable à droite de l’entrée avec la hache de Za. Interrompre le défi et recharger la page. Vérifier que la reprise du défi n’accorde qu’une récompense. Essayer aussi la pioche de Jo sur un rocher. Les trois érables verts et cinq rochers reprennent les défis obligatoires et les délais de renouvellement existants.
3. Dans **Mesures → Marcher vers…**, choisir **cascades**, puis **bassin cristallin**. Traverser les deux ponts au toucher et vérifier que Milo ne peut pas marcher dans l’eau.
4. Choisir **feuillage rose** pour voir la couronne depuis le sentier ouest, puis **arbre ancestral**. Toucher le creux entre les racines, puis choisir **sous la canopée**. Vérifier que Milo reste visible en contournant le tronc et que le feuillage retrouve son opacité à la sortie.
5. Explorer le **cercle de pierres** et la **caverne lumineuse**. Vérifier la fluidité, les halos et la profondeur des lanternes. Comparer les textures après plusieurs retours au village. Sans le paramètre debug, vérifier la reprise au village.

## Ressources et performances

Les trois couches 25 du kit 6B.0 partagent le même ancrage (512, 960) et les mêmes masques de transparence. Les feuilles ont reçu une palette rose et violette lors de la préparation des PNG. Les planches 26 et 27 fournissent la flore, les stèles et les lanternes. Le bassin utilise les tuiles d’eau et de berges existantes, avec les nénuphars de la planche 26. Les cristaux et leurs masques, les cascades, le pont et les décors forestiers réutilisent les textures déjà intégrées.

Le jeu charge ces textures à l’entrée et libère les ressources spécifiques à la sortie. Un seul halo est partagé entre les sources lumineuses. Les variations d’intensité et les images de cascade sont mises à jour uniquement pour les éléments visibles. Les huit identifiants `sanctuary.*` complètent la validation des archives sans imposer de visite aux anciennes parties.
