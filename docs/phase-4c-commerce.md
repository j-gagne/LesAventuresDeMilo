# Phase 4C — Le magasin de Mathi

**Phase 4C terminée et validée.** L’utilisateur a confirmé la validation manuelle du magasin et du système de commerce sur son iPhone.

Depuis la place, marcher vers le nord-est, devant le magasin, puis toucher Mathi et choisir **Magasin**. Son dialogue reste ouvert en arrière-plan pour maintenir la pause. **Retour** puis **Au revoir !** ramènent au jeu.

## Règles et données

- Les 14 ressources et 14 décorations de `src/content/commerce.ts` sont disponibles en quantité illimitée. Les montants sont exprimés du point de vue de Milo. La revente d’une décoration rapporte la moitié du prix unitaire arrondie vers le bas, avant multiplication par la quantité.
- Les haricots utilisent `green-bean` (Fèves vertes dans le sac), la plante suspendue utilise `ivy` (Lierre dans la maison) et les livres décoratifs utilisent `books`. Aucun nouveau sprite. Le portrait vient du dialogue et le son de réussite est synthétisé par Web Audio.
- Seules les piles du sac et les décorations rangées sont comptées. Le coffre personnel, les outils, les trésors, les trophées, les meubles de Pierre et les objets hors catalogue restent exclus. Le tapis à feuilles de départ est traité comme une décoration ordinaire revendable une fois rangée. Les pièces de départ restent à zéro.
- Les objets à poser sur un support conservent les règles de la maison. Pour tester sans table, choisir la plante en pot.

## Sauvegarde

`src/domain/commerce.ts` sépare le calcul du prix et du solde de l’application de la transaction. Le catalogue est un paramètre du moteur. Le choix du commerçant, du village ou des offres accessibles pourra se faire en amont. Les échanges et les défis restent hors périmètre.

`src/ui/shop.ts` ouvre une confirmation sans écrire et verrouille ses boutons pendant la validation. Dans un seul appel à `SaveRepository.update`, la logique compare le solde, la quantité disponible et, pour le mobilier, la révision de la maison avec les valeurs affichées. En cas de divergence, le magasin actualise son affichage sans effectuer l’opération. Le succès suit la fin de la transaction IndexedDB. Le schéma v2 et la migration existante sont conservés. La fabrication et les achats partagent la numérotation des exemplaires dans `src/domain/house.ts`.

## Contrôles locaux

Les deux projets TypeScript, ESLint, Vite, les scripts de validation du contenu et des fichiers distribués ont réussi. Vite avertit que le fichier JavaScript principal dépasse 500 ko. Seul le build racine a été régénéré. NVM a refusé le lanceur npm (NVM4306). Les outils locaux ont été exécutés directement avec Node, sans modification de la configuration globale.

Les 10 tests Vitest de commerce et de fabrication ont réussi. Le seul parcours Playwright exécuté est `tests/e2e/commerce.spec.ts`, sur Chrome installé avec une configuration locale temporaire et une sauvegarde isolée. Les captures en 667 × 320 et 844 × 390 ont permis de corriger le chevauchement des cartes et d’ajouter un contrôle de leur hauteur. Après correction, un essai a dépassé les 18 secondes d’attente de l’entrée dans la maison. Milo était encore dehors. La seule réexécution a réussi en 16,4 secondes sans changement du délai. La cause du retard reste indéterminée. Ces simulations tactiles ne valident ni Safari iOS ni le son sur l’appareil.

## Essai physique

1. En paysage, vérifier les zones sûres, le portrait, le défilement, les boutons et la lecture des nombres. Essayer un article trop cher.
2. Vendre quelques ressources. Choisir plusieurs pommes, annuler puis confirmer. Vérifier le son, le message, le nouveau solde et l’absence de double débit en touchant vite.
3. Acheter une plante en pot, la placer dans la maison et vérifier qu’elle est absente de la vente. La ranger, la revendre puis recharger la même adresse dans Safari.
4. Vérifier que les outils et les meubles indispensables sont toujours présents. Le mode diagnostic est accessible avec `?debug=1`. Utiliser le catalogue normal de la maison pour ce parcours.
