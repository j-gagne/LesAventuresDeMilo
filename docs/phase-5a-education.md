# Phases 5A.2 et 5A.3 — Le défi d’Émilie

**Phases 5A.2 et 5A.3 terminées et validées manuellement sur iPhone par l’utilisateur.**
 Rejoindre Émilie devant la bibliothèque, à l’est du pont, et toucher **Défi**. Un mot est proposé à chaque ouverture. Les boutons **Complète** et **Épelle** permettent de choisir une nouvelle activité. **Quitter** ou la réussite ramènent au village. Ces deux phases ont été livrées sans historique scolaire ni récompenses.

## Phase 5A.4

**Terminée et validée par l’utilisateur sur iPhone.**

Depuis la phase 5B, dans **Exercices libres → Je lis**, prononcer le son en glissant le bouton doré. Les lettres muettes restent visibles sans geste obligatoire. Les phrases se lisent ligne par ligne. Les flèches permettent de revoir une page sans perdre les gestes déjà terminés. **Aide** indique le prochain geste puis prononce le passage. **Réécouter** utilise les prononciations du programme à 0,60. Tester ces commandes en paysage sur iPhone, puis quitter et vérifier la reprise des pouvoirs.

Le moteur sélectionne jusqu’à six pages distinctes selon les semaines du programme et le tirage de MiloApprend. Une série peut ne contenir aucune phrase. Les paramètres propres au jeu se trouvent dans `src/content/education.ts`. L’espace parent est reporté.

IndexedDB conserve les compteurs sous des clés `education.v1:` par type, compétence et identifiant stable du mot ou de la page. La clé `local` du village reste indépendante. Chaque réponse incorrecte compte pour une tentative avec erreur. Un mot terminé compte pour une tentative réussie, assistée si une erreur a déclenché une aide dans cet exercice. Seul le premier parcours complet d’une page dans la série compte comme pratique guidée, sans évaluation orale. Consulter, réécouter ou quitter n’ajoute aucune tentative. La date de dernière pratique est enregistrée en UTC.

## Installation et accès

Le moteur privé `j-gagne/MiloLearningEngine` v0.2.0 est verrouillé sur `74561ccd5b85afb7e32f52053491ed7fc1653b63`. Le verrou figure dans le script d’installation et le checkout du workflow. Le moteur est installé séparément des dépendances npm publiques. Après `npm ci`, exécuter `node scripts/install-engine.mjs` depuis le jeu. Le script prend en argument facultatif le chemin du dépôt du moteur, par défaut `../MiloLearningEngine`. Il lit le commit avec Git et extrait uniquement le manifeste du paquet et sa distribution dans node_modules. Il faut Git et tar. Une modification locale du moteur n’entre pas dans le build.

La présence du secret de dépôt `MILO_ENGINE_READ` a été vérifiée sur GitHub sans consulter sa valeur. Pour renouveler cet accès en lecture, suivre les étapes ci-dessous.

1. Depuis le compte j-gagne, ouvrir [la création d’un jeton finement limité](https://github.com/settings/personal-access-tokens/new). Choisir j-gagne comme propriétaire, définir une expiration et sélectionner **Only select repositories** puis **MiloLearningEngine** uniquement.
2. Sous **Repository permissions**, accorder **Contents → Read-only**. Conserver la lecture des métadonnées imposée par GitHub. Générer le jeton.
3. Dans [les secrets Actions de LesAventuresDeMilo](https://github.com/j-gagne/LesAventuresDeMilo/settings/secrets/actions), créer un **New repository secret** nommé `MILO_ENGINE_READ`. Coller la valeur uniquement dans ce champ et enregistrer. Renouveler avant expiration. Ne jamais utiliser de variable VITE_, de fichier local ou de jeton dans une URL.
4. Le workflow Pages transmet ce secret au workflow de qualité. Seule l’étape de récupération du dépôt privé le reçoit, sans conservation des identifiants. Les PR de forks ne reçoivent pas ce secret et ne peuvent pas construire le moteur privé. Ne pas utiliser pull_request_target pour contourner cette restriction.

Le programme et les fonctions JavaScript nécessaires au jeu sont visibles par les joueurs. Aucun jeton n’est nécessaire dans le navigateur.

## Données et activités

La copie embarquée de MiloApprend-Content est le programme v1 de révision 2026-12-11.1. À la première demande, le jeu consulte le cache local `aventures-milo.school.v1` puis la copie embarquée en cas d’absence ou d’échec. Il tente une actualisation publique en arrière-plan depuis la branche main, avec un délai de cinq secondes. Le moteur vérifie le programme avant remplacement. Une activité commencée garde ses tuiles. La prochaine sélection peut utiliser la nouvelle version. Les données du profil Parent de MiloApprend restent isolées.

La semaine et la portée viennent des paramètres scolaires. La complétion utilise le catalogue du moteur, y compris ses distracteurs et segments silencieux. L’épellation est générée en mémoire à partir des mots admissibles, avec deux distracteurs au maximum validés par le moteur. Les mots dont la construction principale contient un bloc littéral ou muet restent réservés à la complétion. La synthèse vocale française utilise une vitesse de 0,60 et privilégie fr-CA. Pour les cibles à un seul segment demandé, le jeu reprend la formulation audio de MiloApprend lorsque le moteur fournit une prononciation isolée.

Le panneau accepte un nom, un portrait et une action de retour. Il peut être ouvert depuis une future interaction d’arbre, de rocher, de coffre ou d’habitant. Le choix de l’accompagnatrice appartient à l’appelant. Za et Flo auront la même importance, Sophie sera la troisième accompagnatrice. Seule Émilie est raccordée dans cette phase.

## Vérifications

TypeScript, ESLint, builds racine et Pages et contrôle du paquet Pages réussis. Vite avertit de la taille du module principal. Quatre tests unitaires ciblés couvrent contenu, cache, portée, épellation, répétitions et segments muets. Le scénario Playwright sous Chrome en 844 × 390 vérifie le trajet, le toucher, le glisser-déposer à la souris, les erreurs, le retrait d’une lettre, la réussite et la sortie. Le test simule la voix et le chargement distant. La lecture publique du programme a également été vérifiée séparément.

Sur iPhone, essayer un pouvoir actif avant le défi, vérifier la pause du compteur, le volume et la réécoute, le glisser-déposer au doigt, la sélection d’une case, une interruption Safari, puis le retour au village. Vérifier les deux modes. Aucun workflow distant n’a été lancé ou surveillé.
