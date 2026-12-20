# Phase 4A — La maison de Milo

**Phase 4A terminée et validée.** L’utilisateur a confirmé la validation manuelle sur son iPhone. La branche de travail est `codex/phase-4a-maison`.

## Parcours sur iPhone en paysage

1. Ramasser les branches sur la place. Toucher « Maison » pour marcher jusqu’à la porte. On peut aussi toucher directement la porte du chalet vert près de Sophie. Le joystick permet de reprendre la main pendant le trajet.
2. Faire le tour du lit au joystick puis au toucher. Vérifier les passages devant et derrière le mobilier. Sur ordinateur, les commandes de déplacement du village restent actives.
3. Toucher le coffre. Toucher une pile pour transférer une unité vers l’autre côté. Fermer et rouvrir le coffre. Les outils permanents et le solde restent dans le sac.
4. Toucher « Décorer ». Les coches du catalogue indiquent les objets installés. Toucher un objet dans la pièce ou le catalogue, puis son nouvel emplacement. Le contour vert autorise la validation. Essayer la sortie, un autre meuble, le bord de la pièce et les pieds de Milo. Tester « Annuler », « Ranger » et la remise en place.
5. Choisir une couleur pour le lit, la chaise, le tapis à feuilles et les rideaux. Vérifier le bois, les ombres et les plis. Les rideaux se fixent à la fenêtre. Le tapis passe sous les meubles.
6. Toucher « Terminé », puis la porte ou « Sortir ». Recharger la page à la même adresse dans le même navigateur, revenir à la maison et vérifier les objets, les couleurs et le coffre. Le jeu reprend dans le village.
7. Ouvrir le jeu avec `?debug=1`. Sur la place, les boutons « Mesures » et « Test tactile » sont disponibles. Dans « Décorer », essayer par exemple la mini-fontaine, puis poser un trophée sur une table. Revenir en mode normal pour vérifier que ces meubles d’essai ne sont pas acquis.

## Choix de conception et limites

- Le lit et le coffre sont installés. Une chaise, un tapis à feuilles et les rideaux sont proposés en réserve pour essayer les quatre textiles sans achat. En phase 4A, chaque modèle était disponible en un seul exemplaire. La [phase 4B](phase-4b-fabrication.md) permet de fabriquer des exemplaires supplémentaires.
- Le catalogue de décoration complet est temporaire en debug. Les modifications du mobilier d’essai disparaissent en quittant la pièce. Les vrais transferts du coffre restent enregistrés, même en debug.
- La grille utilise un pas de 16 px sur des tuiles de 32 px. Les emprises du manifeste servent aux collisions, avec une profondeur de 72 px pour le lit. L’accès à la porte et au coffre est contrôlé par la navigation. Un support accueille un objet à la fois. Le retirer avant de ranger ou déplacer son support.
- Le kit contient 62 éléments et quatre masques, référencés dans `art/incoming/maison/manifest.json`. Les états du coffre et les éléments de construction ne sont pas des meubles indépendants. Les planches de bois foncées bordent les murs. Les masques expérimentaux omettent une partie des tissus olive. La recoloration complète ces zones par teinte et position, puis module la couleur selon la luminosité. Les variantes sont créées à la demande en mémoire.
- Le catalogue et les paramètres de la pièce sont dans `src/content/house.ts`. Les règles de placement et de transfert sont dans `src/domain/house.ts`. La sauvegarde v2 conserve les données existantes et ajoute à la première entrée une maison versionnée sous `houses['erables.milo']`. Une transaction IndexedDB vérifie la révision et met à jour ensemble le sac et le coffre. En cas de conflit entre onglets, recharger avant de reprendre.
- La pièce est unique. Aucun agrandissement, commerce, artisanat, échange, défi ou système de pêche ajouté.

## Contrôles locaux

Les deux projets TypeScript, ESLint, le build Vite et le manifeste de production ont passé les contrôles. Vite signale la taille du bundle principal. Les six tests de `tests/unit/house.test.ts` ont réussi. Les deux scénarios de `tests/e2e/house.spec.ts` ont réussi dans Chrome local en simulation tactile 844 × 390. Le premier trajet vers le coffre s’était arrêté avant l’arrivée. Le trajet automatique intérieur est maintenant conservé lors d’une image lente, en ignorant le temps écoulé. Le scénario concerné a réussi à sa seule réexécution. La cause précise de l’interruption initiale reste incertaine.
