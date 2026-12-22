# 6C.2 — Les empreintes mystérieuses

Après le retour chez Za, Flo propose la piste. Les groupes 1 à 3 suivent le sentier du quai est des berges vers la sortie du village. Les deux derniers remontent le chemin sud de la forêt. Le carnet, la carte locale et la flèche indiquent la prochaine étape. Seuls les groupes 1, 3 et 5 demandent un défi. Si le tirage donne des maths, ils proposent respectivement comptage, comparaison et comptage.

La pierre et les observations sont des étapes uniques enregistrées hors inventaire marchand. Les deux SVG originaux du jeu représentent les empreintes et la pierre, avec le motif étoilé de la carte. Flo donne 50 XP une seule fois, en plus des trois défis de 10 XP, et conseille de voir Émilie. Aucun accès supplémentaire.

## Programme scolaire

MiloLearningEngine 0.3.0, commit `17b5bf74f3ec8d61d84edd3de0fc9bd5da0ea2c9`. Le [programme distant](https://raw.githubusercontent.com/j-gagne/MiloApprend-Content/refs/heads/main/program.json) et le secours embarqué portent la révision 2026-12-11.1. Les semaines 1 à 15 sont actives en mode toutes semaines. Le catalogue fournit 383 variantes de mots et 101 de syllabes. Les semaines 1 et 2 ne proposent aucune complétion exploitable.

| Semaines par ordre croissant | Variantes de complétion par semaine | Poids du groupe |
| --- | --- | --- |
| 13 à 15 | 41, 28, 41 | 70 % |
| 10 à 12 | 45, 48, 26 | 20 % |
| 1 à 9 | 0, 0, 6, 27, 21, 48, 48, 81, 24 | 10 % |

Auparavant, le jeu tirait parmi les variantes de mots ou les mots à épeler sans pondération temporelle. Le sélecteur commun trie les semaines autorisées jusqu’à la semaine active, prend les trois plus récentes, les trois précédentes et le reste. Il redistribue les poids des groupes vides. Dans le groupe retenu, il évite les cinq dernières cibles françaises si possible et favorise les complétions à plusieurs cases ou à trois segments et plus. Les pourcentages sont des probabilités. Le cache et le secours permettent le jeu hors ligne. Un nouveau programme validé actualise le catalogue pour les prochains tirages.

Milo Apprend propose Complète, Je lis, Je range, Nombre manquant, J’écoute et le mode mixte de nombres. Le jeu utilise les complétions de mots et désormais de syllabes, l’orthographe avec tuiles et les trois exercices numériques objectifs. Son tirage mathématique inclut aussi comptage, comparaison, voisinage, addition et soustraction. Les limites restent à 15, à 10 en comparaison et à 5 pour les opérations. La répartition français et maths reste équiprobable, avec aide illimitée.

Les phrases à compléter sont acceptées si le moteur produit des cases corrigibles. Il n’en produit aucune dans cette révision. La lecture orale de mots et de phrases reste libre, sans notation automatique. Le mode mixte est un tirage, pas un exercice distinct.

## Validation physique réussie sur iPhone

Le joueur a confirmé la validation de la phase 6C.2 sur son iPhone.

### Parcours de vérification

Parler à Flo, suivre la flèche, interrompre puis reprendre un défi, vérifier le changement de repère après réussite. Passer par le village vers la forêt, récupérer la pierre, recharger et retourner chez Flo. Vérifier la réécoute et l’absence de second gain.
