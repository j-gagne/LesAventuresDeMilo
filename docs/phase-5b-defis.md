# Phase 5B — Défis intégrés à l’aventure

**Phase terminée et validée sur iPhone par l’utilisateur.** La migration de MiloApprend est reportée. Le prochain jalon concerne les mathématiques dans LesAventuresDeMilo.

## Parcours de validation sur iPhone

Les étoiles dorées signalent un défi. Sur un érable ou un rocher marqué, donner trois coups puis quitter. Recharger la page et revenir sur le site. Le bouton **Défi** reprend l’exercice sans coup supplémentaire. Vérifier le compteur d’un pouvoir actif et la récolte après réussite.

Essayer aussi une pomme, une fraise ou un légume mûr, un coffre doré, puis une fabrication chez Pierre. Vérifier que le sac reste intact à l’abandon. La cueillette directe sur un arbre fruitier n’existe pas encore. Les fruits disponibles sont les pommes au sol et les fraises du potager.

Chaque habitant propose **Défi**. Chez Émilie, **Exercices libres** conserve également les trois familles dont **Je lis**. La lecture orale ne débloque aucun gain.

## Règles

Les paramètres figurent dans `src/content/education.ts`. Les fréquences des actions concernées restent au moins à 50 %. Za, Flo et Sophie accompagnent respectivement 35 %, 35 % et 30 % des défis du monde. Un habitant accompagne ses propres exercices.

| Action | Fréquence | Gain supplémentaire après réussite |
|---|---:|---|
| Érable ou rocher | 60 % | Une récolte de base et 3 pièces |
| Fruit ou légume | 50 % | Une récolte de base et 2 pièces |
| Fabrication | 100 % | 25 % de chaque coût arrondi vers le bas et 5 pièces |
| Coffre ordinaire | 50 % | 5 pièces |
| Coffre doré | 100 % | 10 pièces |
| Défi d’un habitant | 100 % | 5 pièces |

Un pouvoir de double récolte ajoute une quantité de base supplémentaire. Les trésors des coffres restent uniques. L’aide conserve la totalité du gain.

## Sauvegarde et extension

La sauvegarde v2 accepte un champ facultatif `adventure`. Les emplacements reçoivent un tirage à la première apparition, puis le cycle suivant est préparé lors de la résolution. La présence d’un défi en attente mémorise le troisième coup sans démarrer la repousse. L’identifiant de l’action, le numéro de défi, le tirage de la question, le dernier mot à éviter, l’accompagnatrice et le recours à l’aide survivent au rechargement. Une modification du programme peut changer la question reconstruite. En l’absence de question vérifiable, l’action reste disponible pour une prochaine tentative.

La transaction IndexedDB relit la sauvegarde, vérifie le numéro du défi et la disponibilité de l’action, puis enregistre ensemble la dépense, le résultat, les bonus et la suppression du défi. Les statistiques pédagogiques restent indépendantes. Les futures récompenses pourront compléter la résolution dans `src/domain/adventure.ts`. Le déclencheur dépend seulement du signal de réussite du panneau.

## Repérage mathématique en lecture seule

Dans MiloApprend, `src/content/math-model.ts` distingue trois familles. `ORDER_NUMBERS` ordonne des nombres par déplacement de tuiles. `MISSING_NUMBER` complète une suite avec distracteurs. `HEAR_NUMBER` fait choisir le nombre entendu. Le catalogue, la génération et les règles du plateau de `src/game/math-board.ts` sont candidats à une extraction ultérieure. Le jeu pourra réutiliser le toucher, les tuiles, la réécoute et la résolution des défis. Aucune famille mathématique n’est activée ici.
