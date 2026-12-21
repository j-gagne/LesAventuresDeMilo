# 5E · Carte interactive

**Phase terminée et validée par l’utilisateur sur iPhone.**

À l’ouverture, la carte utilise les tuiles et objets du village, la position de Milo et celle des habitants. Le rendu du terrain est dans `src/game/rendering/mapView.ts`. Les destinations et les points d’approche sont dans `src/domain/destinations.ts`. Les repères de missions et de cadeaux utilisent la progression sauvegardée. La consultation suspend le monde et les pouvoirs.

Faire glisser la carte et pincer pour zoomer. Les boutons de zoom et la liste des lieux facilitent la sélection des repères proches. Toucher une destination pour prévisualiser le trajet. Une cible inaccessible ne permet pas de lancer le déplacement.

**Y aller** utilise la navigation du village. Depuis la maison, Milo rejoint d’abord la sortie. À l’approche d’un habitant, celui-ci attend Milo. Reprendre le joystick pour annuler le trajet. L’arrivée laisse au joueur le choix d’interagir.

Sur iPhone, essayer un trajet depuis la maison vers Jo, puis le quai. Vérifier le pincement, l’interruption au joystick et la reprise du temps de jeu.
