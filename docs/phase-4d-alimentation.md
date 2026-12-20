# Phase 4D — Alimentation et interactions

**Phase 4D terminée et validée.** L’utilisateur a confirmé la validation manuelle complète sur son iPhone.

Les contrôles réalisés pendant le développement ont réussi, dont TypeScript, ESLint, le build Vite, la validation des ressources, les 12 tests unitaires ciblés et le parcours tactile Playwright sous Chrome. Vite signale que le fichier JavaScript principal dépasse 500 ko.

## Règles

Le sac affiche le pouvoir et sa durée avant le geste **Manger** ou **Boire**. Les 16 fiches de `src/content/food.ts` reprennent les identifiants du sac. La vision nocturne reste réservée et la carotte ne peut pas être consommée. Aucun mode d’obtention supplémentaire n’a été ajouté pour les plats et boissons.

Le champ facultatif `powers` de la sauvegarde v2 contient les échéances en millisecondes de jeu actif par aliment. Une transaction IndexedDB relit la quantité et l’échéance avant de retirer une unité et de prolonger son effet. Le temps restant se calcule avec l’horloge des coffres, suspendue dans les menus bloquants et en arrière-plan. Une fermeture brutale peut perdre les dernières secondes depuis le point de sauvegarde périodique de cinq secondes.

Les effets distincts restent actifs ensemble. Pour la marche ou un outil, le meilleur pourcentage s’applique pendant le chevauchement. Les outils accélèrent sans modifier le nombre de coups ni la repousse. La récolte double vise les produits ramassés ou récoltés, y compris les branches pour le bois, sans doubler le minerai, les achats ni les coffres. Les bleuets indiquent la direction du coffre disponible le plus proche dans un rayon de 300 px.

## Rendu

Les sept planches de `Milo-kit-phase-4D.zip` sont dans `public/assets/phase4d`. Les dimensions et empreintes correspondent au manifeste de `art/incoming/phase4d`. La tenue de base est intégrée aux planches. Les textures utilisent le préfixe `milo.base`. Le contenu de la main est superposé aux images prévues, sauf de dos où les ancrages sont nuls. Les sons sont synthétisés localement.

Toucher un siège ou un lit placé dans la maison pour s’en approcher. Le rendu utilise les ancrages du meuble sans modifier sa couleur ni la case libre de retour. Pour se lever, utiliser le joystick, les flèches ou **Se relever**. La porte sud du jardin est animée sur 320 ms. Le passage reste libre pour le calcul des chemins, les clôtures voisines restent solides.

## Essai sur appareil

1. Acheter deux pommes et une poire chez Mathi. Vérifier le cumul, les compteurs, la pause dans le sac et la reprise après rechargement.
2. Essayer les bleuets près d’un coffre et vérifier la disparition de la flèche après ouverture. Comparer les récoltes avec et sans bonus.
3. Toucher les trois types de siège, manger assis, se relever, puis tester le lit. Vérifier les gestes, le son et les couleurs personnalisées.
4. Traverser la porte du jardin dans les deux sens et faire demi-tour au seuil. Vérifier que les diagnostics restent réservés à `?debug=1`.
