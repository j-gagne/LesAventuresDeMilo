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
Décision utilisateur de phase 1B.1, prioritaire sur les anciennes tenues et images : cheveux courts légèrement roux, plus longs sur le dessus avec un toupet; yeux verts; chandail rayé beige et brun; pantalon noir; espadrilles rouges. Aucun sac à dos initialement (accessoire optionnel futur). Visage et proportions validés avec ChatGPT, expressions joyeuses et lisibles. Pas de logo de marque. La marche v2 est définitive après validation en jeu des quatre orientations par l’utilisateur. Les poses d’attente originales sont conservées. Aucune personnalisation vestimentaire implémentée.

Pour Milo en 1B.1 : cellules 80 × 80, hauteur visible cible 64 pixels, ancrage aux pieds (40, 72), deux images d'attente et huit de marche par orientation. Marche v2 à 10 images/s. Ces dimensions ne fixent pas celles des décors.

Les références A pour les proportions et B pour les expressions restent les repères de conception. Tenues futures prévues pour l'exploration, l'hiver, la plage, le jardinage, la menuiserie, la magie, le soccer et le pyjama. Les compagnons prévus sont le chien, le chat, le lapin, le renard et le petit dinosaure vert amical, avec les mêmes capacités.

## Flo et Za
La phase 3A change leurs rôles et lieux de promenade. Chacune conserve son identité visuelle, son portrait et sa planche du kit v2. Flo garde ses sept poses de marche par direction et Za ses huit poses. Les rôles actuels sont définis dans le GDD et les données du village.

## Production graphique
Proposition initiale : tuiles 32×32, personnage 48–64 px de haut, cellule de sprite à fixer après test; ancrage aux pieds stable. Quatre orientations graphiques, mouvement huit directions. Idle, marche, course, ramassage, coffre, coupe du bois, célébration; ensuite pêche, arrosage, manger, dormir, caresser, luge. Définir une grille et un atlas cohérents, transparence, noms stables, dimensions et cadence documentées. Couches corps/cheveux/vêtements/accessoires alignées par frame; vérifier clipping et ordre de profondeur. Pas d'agrandissement flou des sprites. Les illustrations conceptuelles ne doivent pas être découpées automatiquement en assets de production sans validation.

## Interface
Paysage iPhone, zones sûres, joystick translucide gauche, action droite, mission compacte repliable, sac/carte/maison/réglages. Aucun cœur ni barre de survie. Panneaux crème/bois, pictogrammes lisibles, gros boutons (cible 44 CSS px minimum), texte français accentué, états sélectionnés distincts autrement que par couleur. Inventaire illustré, garde-robe avec aperçu, défi lecture et maths avec audio, décoration par toucher. Tester sur appareil réel. Réduire particules et animations si performances insuffisantes.

## Audio
Ambiance propre à chaque village, sons doux et distincts, musique sans boucle agressive. Voix françaises claires, consignes réécoutables, réglages séparés musique/effets/voix. Audio original ou sous licence compatible, provenance documentée. Tester les voix et restrictions audio iOS.
