# Phase 4B — Fabriquer avec Pierre

**Phase 4B terminée et validée.** L’utilisateur a confirmé la validation manuelle complète sur son iPhone. La branche de travail est `codex/phase-4b-fabrication`.

## Essai manuel en paysage

1. Aller au nord de la place, devant la menuiserie. Parler à Pierre et toucher « Fabriquer un objet ». Vérifier que la promenade s’arrête. « Retour » ramène au dialogue de Pierre.
2. Choisir un objet trop cher. Les nombres de « Coût » et « Dans mon sac » sont séparés et alignés. Le manque est écrit en toutes lettres avec sa quantité et le bouton « Fabriquer » est désactivé.
3. Couper deux érables exploitables pour obtenir quatre bûches. Choisir la chaise. Comparer les deux nombres, fabriquer et vérifier les étoiles, le son, le message de réussite et le nouveau solde de bois.
4. Retourner à la maison et ouvrir « Décorer ». Choisir la nouvelle chaise, changer sa couleur, la placer et vérifier que l’autre exemplaire reste indépendant. Recharger la page puis vérifier le sac et la maison.
5. Fabriquer et placer un coffre supplémentaire. Déposer un objet par ce coffre puis le reprendre par le premier. Les deux donnent accès au même contenu.

Utiliser le mode normal pour vérifier la persistance du placement. En mode debug, les essais de décoration restent temporaires comme en phase 4A. Les fabrications de Pierre sont réelles dans les deux modes.

## Recettes de départ

| Matériau du sac | Quantité | Meubles au choix |
|---|---:|---|
| Bois | 3 | Tabouret |
| Bois | 4 | Chaise, table de chevet |
| Bois | 5 | Petite étagère |
| Bois | 6 | Table, banc |
| Bois | 8 | Coffre, commode, lit |
| Bois | 10 | Bibliothèque |
| Bois | 12 | Armoire |
| Pierre | 12 | Mini-fontaine |

Le bois correspond aux bûches récoltées (`log`) et la pierre à `stone`. Les branches, les planches, les pièces et le contenu du coffre ne sont jamais débités. Les douze recettes de `src/content/recipes.ts` sont accessibles dès le départ. Chaque coût associe des identifiants de matériaux à des quantités. Le tableau de comparaison réserve une ligne par matériau. Les illustrations viennent du catalogue de la maison et des icônes du sac.

## Intégrité de la sauvegarde

La fonction `craft` dans `src/domain/crafting.ts` relit les quantités et la révision de la maison dans la transaction IndexedDB du dépôt existant. Elle déduit le coût et ajoute le meuble en une seule écriture. Le succès est annoncé après confirmation. Une demande issue d’une révision périmée est refusée. L’interface ignore les pressions répétées pendant la transaction et la courte animation de réussite.

La maison est initialisée si nécessaire, même avant la première visite. L’identifiant du modèle et le numéro d’exemplaire `copy` distinguent les meubles. Pour les sauvegardes 4A, le numéro absent vaut 1. La position, la couleur et le rangement de chaque exemplaire sont indépendants. Chaque coffre placé doit rester accessible.

## Contrôles locaux

Les deux projets TypeScript, ESLint et le build Vite ont réussi. Vite avertit que le bundle principal dépasse 500 ko. Les douze tests unitaires ciblés sur la fabrication et la maison ont réussi. Le parcours Playwright de fabrication a réussi dans Chrome local en simulation tactile 844 × 390, avec un sac de test isolé. Il couvre l’insuffisance de pierres, les quantités alignées, les pressions rapides, deux fabrications, le rechargement et le placement. Le catalogue a également été inspecté en 667 × 320.
