# Phase 2 — Habitants du Village des Érables

**Phase 2 officiellement validée par l’utilisateur après ses essais visuels et fonctionnels sur iPhone.** La branche part du commit de fusion 8896b00.

## Backlog technique

Le [rapport de la PR #5](https://github.com/j-gagne/LesAventuresDeMilo/actions/runs/50190572993/job/154786555745)
indique 104 réussites et quatre échecs antérieurs aux PNJ. Deux scénarios ont échoué sous Chromium à la racine et sous le sous-chemin de déploiement.

- Traversée du pont au toucher depuis la place.
- Animations de marche et d’attente de Milo dans les quatre orientations.

Ces incidents restent ouverts. Leur cause reste indéterminée. Les résultats ciblés
des PNJ sont consignés séparément.

## Intégration

Le manifeste du kit v2 fixe les cellules 112 × 104, l’ancrage (56, 96), les indices
des quatre orientations et les cadences. Les cycles de Flo et Gisèle comportent
sept images de marche, les autres huit. Chaque attente utilise deux images.
Les dix portraits et dix planches d’animation sont les seuls PNG du kit publiables.

Les données dans `src/content/erables-residents.ts` séparent l’identité, le rôle,
la salutation et les promenades du système commun. Les identifiants restent stables
pour les futurs dialogues. Les circuits sont vérifiés à la création avec une
empreinte de 26 × 16 aux pieds. Les habitants proches de la caméra suivent ces
segments à vitesse limitée et font des pauses. Ils cèdent le passage à Milo
sans ajouter d’obstacle dynamique à sa navigation. Milo peut donc les traverser.
Un toucher lointain utilise la navigation existante et immobilise temporairement
l’habitant ciblé. La conversation suspend les commandes. Chaque habitant dispose d’un message personnalisé. Aucun système de mission ou de transaction.

## Contrôles locaux ciblés

Deux tests unitaires réussis (fichiers et indices, circuits et pauses).
Le scénario tactile a réussi dans Chromium et WebKit mobile simulé à la racine.
Lors de la phase 2, il couvrait Flo et Jo, les portraits, la fermeture et la reprise des commandes.
Typage, lint, manifeste et build de production réussis. Suite complète non lancée.
Aucune nouvelle régression observée dans ce périmètre. Aucun chiffre de performance
sur iPhone réel ne peut être déduit de ces essais.

## Essai sur iPhone en paysage

1. Sur la place, parler à Za avec le bouton, puis toucher Jo. Vérifier la
   lisibilité des portraits et fermer chaque dialogue avec « Au revoir ! ».
2. Toucher un habitant éloigné et reprendre la main au joystick avant l’arrivée.
3. Au nord, observer Gisèle, Pierre et Mathi. Au sud, retrouver Sophie près de
   la maison, Denis à la mairie et Maxou au quai.
4. Traverser le pont vers Émilie à la bibliothèque et Flo au verger.
5. Vérifier la marche, les arrêts et la profondeur de chaque personnage.
   Comparer la fluidité sur la place et près du pont avec `?debug=1`.
