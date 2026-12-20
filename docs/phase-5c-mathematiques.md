# Phase 5C — Mathématiques interactives

**Phase validée par l’utilisateur.** Les validations locales ont couvert les huit familles, la reprise d’un défi et l’isolation des essais.

## Essais sur iPhone

Ouvrir le jeu en paysage. Avec `?debug=1`, choisir **Tester les maths** dans **Mesures**. Le lien direct `?debug=1&math=1` ouvre le sélecteur des huit familles. Cette page utilise la copie embarquée du programme, sans lancer le village, ouvrir IndexedDB ou distribuer de récompenses. Choisir une famille pour recommencer après une réussite ou une sortie.

- Ranger les tuiles par glissement ou en touchant un nombre puis une case. On peut échanger deux nombres déjà placés.
- Compléter une suite, retrouver le nombre entendu et choisir le nombre juste avant ou après.
- Toucher les objets dans l’ordre voulu, vérifier les numéros et la voix, puis toucher **Recompter**. Tester aussi le regroupement et le retrait des objets.
- Comparer les deux groupes en écoutant **plus** ou **moins**. Utiliser **Réécouter** dans chaque famille.

En partie normale, essayer un défi d’habitant ou une ressource étoilée avec un pouvoir actif. Quitter et reprendre, faire une erreur, puis réussir. Vérifier le compteur de pouvoir, la prononciation française à 0,60 et le gain unique.

## Règles et sauvegarde

Le moteur privé MiloLearningEngine 0.3.0 est verrouillé au commit `17b5bf74f3ec8d61d84edd3de0fc9bd5da0ea2c9`. Le moteur construit les questions, valide les réponses et gère le placement des nombres. Le jeu fournit les illustrations, les gestes, les animations et l’audio.

Dans `src/content/education.ts`, `mathShare` vaut 0,50. La matière est tirée une seule fois par nouveau défi. Si la matière tirée ne fournit aucune question admissible, le jeu essaie l’autre matière. Les défis 5B déjà en attente gardent la priorité au français. Le tirage enregistré reconstruit la question et ses choix à programme identique. Les règles de gains et d’accompagnement de la [phase 5B](phase-5b-defis.md) restent en vigueur.

Les limites de `mathLimits` plafonnent les nombres du programme selon les semaines admissibles. Reconnaissance, suites et voisins vont jusqu’à 15, le dénombrement de 1 à 15 et la comparaison jusqu’à 10. Le résultat d’une addition et le départ d’une soustraction sont limités à 5. Aucun résultat négatif. Si le programme ne déclare pas le zéro et que toutes les semaines sont admises, le moteur le complète pour l’écoute, les voisins et les opérations. Une sélection explicite de semaines reste stricte.

Les statistiques de type `math` distinguent chaque compétence et chaque question. Compter, réécouter ou sortir ne valide aucune réponse. Une première erreur déclenche l’assistance, sans réduction des gains.
