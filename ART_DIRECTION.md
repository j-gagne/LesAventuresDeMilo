# Direction artistique — Les aventures de Milo

## Références validées
- [Érables en situation mobile](docs/references/erables.png) : référence principale de composition, échelle et ambiance.
- [Flocons, maisons et interfaces](docs/references/flocons-et-interfaces.png) : contraste saisonnier, panneaux illustrés et intérieur.
- [Milo et compagnons](docs/references/milo-compagnons.png) : personnage et dinosaure.
- [Variantes A/B/C](docs/references/variantes-milo.png) : référence de conception complémentaire.
Les images sont des concepts, pas des sprites ni des interfaces fonctionnelles. Le texte des décisions prévaut sur les incohérences des images (cœurs à supprimer, tenue à corriger). Ne pas publier les photos originales de l'enfant; elles ne font pas partie du paquet. Ne pas copier les ressources de jeux commerciaux.

## Style
Pixel art moderne détaillé, chaleureux, naturel, légèrement magique, non 8-bit rudimentaire. Vue du dessus inclinée cohérente, silhouettes lisibles, couleurs riches mais contraste suffisant. Inspirations générales : richesse des décors, exploration et personnalisation des jeux cozy; assets originaux. Érables : verdure, bois, eau turquoise, fleurs, place centrale. Flocons : neige bleutée, sapins, chalets, fenêtres dorées, lanternes. Intérieurs : bois chaleureux, mobilier distinct, petite pièce initiale puis agrandissements. Jour/nuit avec éclairage doux, eau, vent, oiseaux, papillons et neige; ne jamais compromettre la lisibilité.

## Milo
Visage et proportions A (naturel, aventureux), expressions B (joyeux, curieux, surpris, concentré), tenue C : chandail rayé beige/brun, pantalon vert, espadrilles. Cheveux courts châtains, visage inspiré des références validées. Pas de logo de marque. Tenues déblocables : explorateur, hiver, plage, jardinier, menuisier, magique, soccer, pyjama. Compagnons : chien, chat, lapin, renard, petit dinosaure vert amical; mêmes capacités.

## Production graphique
Proposition initiale : tuiles 32×32, personnage 48–64 px de haut, cellule de sprite à fixer après test; ancrage aux pieds stable. Quatre orientations graphiques, mouvement huit directions. Idle, marche, course, ramassage, coffre, coupe du bois, célébration; ensuite pêche, arrosage, manger, dormir, caresser, luge. Définir une grille et un atlas cohérents, transparence, noms stables, dimensions et cadence documentées. Couches corps/cheveux/vêtements/accessoires alignées par frame; vérifier clipping et ordre de profondeur. Pas d'agrandissement flou des sprites. Les illustrations conceptuelles ne doivent pas être découpées automatiquement en assets de production sans validation.

## Interface
Paysage iPhone, zones sûres, joystick translucide gauche, action droite, mission compacte repliable, sac/carte/maison/réglages. Aucun cœur ni barre de survie. Panneaux crème/bois, pictogrammes lisibles, gros boutons (cible 44 CSS px minimum), texte français accentué, états sélectionnés distincts autrement que par couleur. Inventaire illustré, garde-robe avec aperçu, défi lecture et maths avec audio, décoration par toucher. Tester sur appareil réel. Réduire particules et animations si performances insuffisantes.

## Audio
Ambiance propre à chaque village, sons doux et distincts, musique sans boucle agressive. Voix françaises claires, consignes réécoutables, réglages séparés musique/effets/voix. Audio original ou sous licence compatible, provenance documentée. Tester les voix et restrictions audio iOS.
