# Les aventures de Milo — Game Design Document
Version 0.1 — conception validée, équilibrage provisoire.

## Vision et règles
Jeu solo éducatif d'aventure et de simulation de vie, en français, pour un enfant de six ans, évolutif avec son niveau scolaire. Phaser, web/PWA, iPhone paysage prioritaire, iPad et ordinateur également. Exploration libre et histoire principale. Pixel art moderne, vue du dessus inclinée. Aucun combat, arme de combat, points de vie, faim obligatoire, mort, publicité, microtransaction, classement compétitif ou obligation quotidienne. Hache uniquement pour le bois. Pas de limite de temps éducative ni de perte de récompense pour une erreur. Navigation possible sans savoir lire. Audio des dialogues et consignes, musique et ambiances réglables. Pause et reprise à tout moment.

## Histoire et monde
Milo arrive aux Érables, reçoit une petite maison et un carnet. Il reconnecte cinq villages en restaurant chemins, ponts, gare et quai, puis organise une fête commune. Aucun méchant nécessaire. Chaque restauration change durablement le décor et débloque des activités. Villages assez grands, avec zones distinctes, chemins explorables et transport rapide déblocable. Retour maison toujours accessible. Cible indicative : traversée directe d'un village en 60–90 secondes.

| Chapitre | Village | Activités |
|---|---|---|
| 1 | Érables | Bois, jardinage, pont, adoption, gare |
| 2 | Flocons | Luge, sculptures de neige, chocolat chaud, fête hivernale |
| 3 | Coquillages | Bateau, plage, trésors |
| 4 | Champignons | Sentiers, indices, recettes de potions fictives |
| 5 | Cristaux | Grottes, énigmes, dernières connexions |
| 6 | Tous | Grande fête, puis exploration libre |

## Boucle de jeu
Explorer → récolter/découvrir → aider un habitant → gagner un objet → personnaliser/construire → débloquer une zone. Les activités libres restent disponibles sans avancer l'histoire. Missions principales (10–20 min), secondaires (2–5 min), découvertes spontanées (30–90 s), durées indicatives. Carnet illustré, objectif audio, progression et récompense; au plus trois objectifs visibles. Aide directionnelle et carte. Pas de grind important.

## Érables : lieux et habitants
Place centrale et fontaine, maison et jardin de Milo, mairie (Denis), menuiserie (Pierre), boulangerie (Gisèle), jardin communautaire, bibliothèque (Émilie), magasin (Mathi), forêt, rivière, pont, clairière/refuge, gare. Sophie guide Milo près de la maison. Za, exploratrice passionnée de chasses au trésor et d’énigmes, se promène sur la place centrale avec Jo. Flo, protectrice des animaux, aime la nature et le jardinage. Elle se promène près du verger. Maxou reste près du quai. Les dix habitants validés remplacent la distribution initiale. Routines simples, commerces accessibles même la nuit. Bâtiments importants visitables. Les transformations du monde sont persistantes.

Les noms du tableau de missions et de l’exemple du pont ci-dessous appartiennent au scénario initial. L’attribution des missions aux habitants du kit v2 reste à valider séparément.

| Mission principale | Actions et apprentissage | Récompense |
|---|---|---|
| Bienvenue | Suivre Arthur, découvrir maison | Maison, carnet |
| Premier trésor | Trouver coffre visible | Casquette, pièces |
| Rencontre Léo | Dialogue et interaction | À préciser |
| Un peu de bois | Récolter, compter | Plan de meuble |
| Maison à mon goût | Placer un meuble | Mobilier |
| Commande Rosalie | Lire/compter produits, livrer | Recette, nourriture |
| Jardin oublié | Restaurer, planter, compter | Pelle |
| Secrets Alice | Lire indices adaptés | Carte au trésor |
| Pont des Érables | Récolter, calculer 8−3, reconnaître outils | Pont, clairière |
| Nouvel ami | Préparer nourriture et lit | Compagnon au choix |
| Vieille gare | Récolter et restaurer | Transport rapide |
| Vers les Flocons | Voyager | Chapitre 2 (extension) |

Exemple pont : Léo a 3 bois sur 8; Milo identifie les 5 manquants et les outils (scie, vis, marteau), puis voit le pont réparé. Les mots exacts dépendent du programme actif. Prévoir une aide graduelle, sans blocage permanent.

## Outils et récolte — phase 3C validée

Les dons suivants remplacent les anciennes récompenses d’outils du tableau de missions.
Za offre la hache, Jo la pioche et Flo l’arrosoir dès la première conversation.
Chaque outil est gratuit, permanent et unique. Milo choisit automatiquement l’outil
adapté, sans usure, limite d’énergie ni réserve d’eau.

Trois coups suffisent pour couper un érable exploitable ou épuiser un rocher.
Au potager, un arrosage permet à une pousse de mûrir. La récolte libère la
parcelle pour un nouveau cycle. Les délais avancent uniquement en jeu actif.
Les récompenses rejoignent automatiquement le sac.

## Objets, économie et récompenses
Une monnaie virtuelle, bois, pierre, fruits/légumes, plantes, cristaux, outils, meubles, vêtements, plans, clés, billets et collections. Sac sans limite artificielle, piles d'objets identiques, catégories illustrées, nom audio. Outil contextuel automatique. Magasin achat/vente; vêtements cosmétiques sans statistiques. Garde-robe accessible partout. Certaines missions offrent un choix de cadeaux; les autres choix restent obtenables ultérieurement. Prix indicatifs : pomme 2, chandail 20, casquette 30, plante 15, tapis 35 pièces; lit animal 8 bois, bibliothèque 12 bois, agrandissement 40 bois + 100 pièces. Ajuster par tests, pas de monnaie réelle.

Coffres ordinaires faciles à trouver, renouvelables selon jours virtuels ou activités; coffres d'exploration, éducatifs et légendaires uniques pour les récompenses spéciales. Emplacements prédéfinis, aucune obligation de connexion réelle. Album des découvertes. Récompenses identiques malgré erreurs éducatives.

## Maison, construction, nourriture
Petite maison principale évolutive; chalets achetables dans les autres villages plus tard. Inventaire partagé; un meuble placé ne peut être réutilisé avant rangement. Placement tactile sur grille, aperçu, rotation si applicable, déplacement/rangement gratuits; collisions et accès aux portes garantis. Personnalisation extérieure (toit, murs, clôtures, fleurs). Construction aussi de certains éléments publics via missions. Nourriture facultative : bonus temporaires sans pénalité, non cumulables excessivement. Exemples pomme vitesse 2 min, sandwich vitesse 5 min, soupe construction 5 min, chocolat chaud déplacement neige 5 min; durées à équilibrer. Recettes et cuisine.

## Compagnons
Choix au refuge après le pont : chien, chat, lapin, renard, petit dinosaure. Nom et variantes de couleur. Capacités équivalentes, suivent Milo, signalent parfois un trésor, jouent, dorment et portent des accessoires. Aucun entretien obligatoire ni punition. Adoption supplémentaire et changement de compagnon plus tard.

## Temps, météo, activités
Cycle accéléré, cible 30 minutes de jeu actif par jour virtuel (matin 3, jour 17, soir 4, nuit 6). Pause hors jeu, menus bloquants et défis. Dormir facultatif pour passer au lendemain. Météo surtout esthétique, pluie peut arroser. Événements non manquables définitivement. Mini-jeux intégrés au monde : pêche (collection/aquarium), soccer, cuisine, luge, chasse au trésor, bonhomme de neige. Participation récompensée; records personnels facultatifs. Pas de violence envers les animaux.

## Pédagogie
Lecture : source commune MiloApprend-Content, semaine active configurable, copie locale valide, aucun changement imposé à Milo Apprend. Maths : programme indépendant par compétences (nombres, dénombrement, additions, soustractions, comparaison, suites, monnaie, mesures, géométrie, problèmes). Début 0–10, progression configurable; alignement scolaire québécois à valider. Défis explicites courts, apprentissage par action (panier 3 pommes + 2 poires), indices intégrés au monde. Certains défis obligatoires pour histoire, d'autres facultatifs. Audio de consigne et répétition; ne pas révéler involontairement le mot cible dans un exercice de lecture. Aide visuelle, essais illimités, solution accompagnée si difficulté. Adaptation locale par historique, espacement des mots difficiles, difficulté indépendante des villages. Espace parent protégé des manipulations accidentelles : niveau, semaine, compétences, résultats. Aucun service IA requis.

## Contrôles et interface
Joystick gauche, action contextuelle droite, toucher sol pour marcher et objets pour approcher/interagir, clavier ordinateur. Joystick annule chemin automatique. Destination inaccessible : point atteignable proche ou indication claire. Carte, sac, maison, réglages, mission compacte; pas de cœurs. Menus tactiles grands, audio, pause. Voir ART_DIRECTION.md et TECHNICAL_DESIGN.md.

## Périmètre
Prototype : petite zone, personnage, caméra, collisions, deux modes de déplacement; pas de systèmes complets. V1 : Érables, environ 12 missions principales (gare comme fin provisoire), secondaires, 10 habitants, 5 choix de compagnons, deux mini-jeux, maison évolutive, lecture/maths, sauvegarde locale. Vision finale : cinq villages et extensions. Quantités, prix, durées, noms secondaires et détails d'équilibrage restent ajustables avec validation.
