# Phase 6B.3 — Prairie sauvage

L’utilisateur a confirmé la validation physique de la phase 6B.3 sur iPhone. Aucun relevé chiffré de performance n’a été communiqué.

## Validation sur iPhone en paysage

Le mode debug partage les données de la partie locale. Une sauvegarde préalable est possible dans le village via **Profil → Paramètres → Exporter ma partie**.

1. Ouvrir le village avec `?debug=1`. Depuis une autre zone, sélectionner **Retour au village**. Dans **Mesures**, choisir **Prairie sauvage** puis masquer le panneau.
2. Depuis le départ du verger, toucher le pommier à gauche et choisir **Cueillir**. Quitter le défi avant la réponse et vérifier l’absence de gain. Recharger la page avec le même paramètre et reprendre le défi. Vérifier que le sac reçoit une seule récompense puis que les pommes redeviennent rouges après une minute de jeu actif.
3. Vérifier également les fraisiers, la coupe du bois et l’extraction de pierre. Les fruits se cueillent à la main. La hache de Za et la pioche de Jo restent nécessaires pour le bois et la pierre. Les quinze sites exigent un défi réussi pour chaque récolte.
4. Ouvrir **Mesures → Marcher vers…**. Choisir **moulin à vent** pour observer les ailes, puis **porte du moulin** pour passer devant la façade. Explorer le champ de fleurs, les saules, les rives de l’étang, le belvédère et la grotte. Entrer dans le pâturage par le nord-est. Le joystick peut interrompre les itinéraires.
5. Relever la fluidité, le temps de transition et les textures après plusieurs allers-retours. Revenir au village, exporter puis réimporter pour vérifier les récoltes et défis. Ouvrir la page sans paramètre pour confirmer que les accès techniques restent masqués.

## Contenu et rendu

La carte de 150 × 80 tuiles de 32 px reprend la composition de la maquette `references/cartes/03-prairie.png`. Le moulin et le verger sont à l’ouest. L’étang et les saules occupent le centre. Le belvédère rocheux et la grotte sont au nord-est. Les bâtiments et la grotte sont des repères extérieurs. Le pâturage reste vide, sans personnage ni animal.

Le kit 6B.0 fournit cinq PNG de production. La planche 02 contient 24 cellules de fleurs de 128 × 128 px. Deux saules de la famille 15 et les deux couches du moulin 16 sont chargés à la demande. Les ailes tournent autour du moyeu peint en (256, 252), posé sur la façade en (256, 205). La rotation est suspendue hors champ. Le jeu libère les textures spécifiques au départ de la prairie.

## Récoltes et sauvegarde

Les quatre pommiers et les trois fraisiers utilisent le système de défis de fruits. La repousse de 60 secondes est un réglage initial. Les pommiers partagent une variante de texture calculée à partir de l’image de production. Les fraisiers réutilisent la pousse du potager. Les huit autres sites utilisent les règles de la hache et de la pioche.

Les identifiants `meadow.*` persistent dans la partie et les exports depuis le village. Les fichiers antérieurs sans visite de la prairie restent acceptés. Le mode normal ignore la position technique qui reste locale. Les versions antérieures du jeu peuvent refuser les nouveaux identifiants.
