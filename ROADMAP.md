# Roadmap — développement par jalons
Ne pas lancer plusieurs phases sans validation. Chaque phase : plan court, implémentation limitée, tests, démonstration, rapport des limites, validation utilisateur. Les phases suivantes sont des objectifs, pas des délais promis.

**Statut : phase 0 terminée et officiellement validée par l'utilisateur**, y compris
les essais manuels sur ordinateur et iPhone. Référence d'intégration :
[pull request #1](https://github.com/j-gagne/LesAventuresDeMilo/pull/1).
**Phase 1A officiellement validée le 17 décembre 2026**, réalisée sur
`codex/phase-1a-movement`. L'utilisateur confirme les essais ordinateur/iPhone,
les huit scénarios du correctif de zoom Safari, le multitouch, une fluidité observée
de 60 FPS et un essai réussi avec Milo. Aucun relevé de performance supplémentaire
n'est déduit de cette validation.
Voir [le bilan et la procédure d'acceptation](docs/phase-1a-validation.md).
Suivi de l'intégration : [pull request #2](https://github.com/j-gagne/LesAventuresDeMilo/pull/2).
La phase 1A est définitivement validée, correctif `c0bfffa` inclus. La PR #2 est
fusionnée dans `main` après vérification ponctuelle des contrôles réussis.
La CI après fusion sera vérifiée par l'utilisateur, sans surveillance par Codex.
**Phase 1B.1 terminée.** La marche v2 est définitive après validation visuelle en jeu par l’utilisateur dans les quatre directions. Les poses d’attente originales sont conservées. Voir le [bilan](docs/phase-1b1.md).

**Phase 1B.2 officiellement validée après les essais sur iPhone.** La zone de calibration reste accessible. Le terrain de régression reste disponible.
Voir le [bilan de la phase 1B.2](docs/phase-1b2.md).

**Phase 1C officiellement validée.** Le kit d’extension validé est intégré dans une zone jouable
du Village des Érables. L’utilisateur confirme la réussite des essais visuels et fonctionnels sur son iPhone.
La [PR #5](https://github.com/j-gagne/LesAventuresDeMilo/pull/5) a été fusionnée
manuellement malgré des échecs CI signalés par l’utilisateur. Ces échecs précèdent
le travail sur les PNJ et restent au [backlog technique](docs/phase-2-pnj.md#backlog-technique).

**Phase 2 officiellement validée.** L’utilisateur a validé sur iPhone le rendu et le
fonctionnement des dix habitants, leurs promenades et les dialogues de proximité.
Les autres interactions envisagées restent hors du périmètre livré. Voir le
[bilan de phase 2](docs/phase-2-pnj.md).

**Phase 3A — Inventaire officiellement validé par l’utilisateur.** Ce mandat couvre le sac, la collecte et la sauvegarde locale versionnée. L’utilisation des outils, les achats, les échanges et les autres interactions restent hors périmètre. Voir [les essais de phase 3A](docs/phase-3-inventaire.md).

**Phase 3B — Coffres intégrés dans main** via la [PR #9](https://github.com/j-gagne/LesAventuresDeMilo/pull/9).

**Phase 3C — Outils et récolte officiellement validés sur iPhone.** L’utilisateur a approuvé toutes les fonctionnalités et animations, y compris les dons, la coupe des érables, l’exploitation des rochers et l’arrosage du potager. Voir le [bilan de phase 3C](docs/phase-3c-outils.md).

**Phase 4A — La maison de Milo est terminée et validée.** L’utilisateur a confirmé la validation manuelle sur iPhone. Cette étape couvre la pièce initiale, le coffre personnel, la décoration sur grille, les couleurs des textiles et la sauvegarde locale. Voir le [bilan de la phase 4A](docs/phase-4a-maison.md).

**Phase 4B — Fabrication avec Pierre terminée et validée.** L’utilisateur a confirmé la validation manuelle complète sur son iPhone. Les douze recettes de départ permettent de fabriquer plusieurs exemplaires d’un meuble. La sauvegarde enregistre ensemble les matériaux dépensés et le meuble obtenu. Voir le [bilan de la phase 4B](docs/phase-4b-fabrication.md).

**Phase 4C — Magasin de Mathi et commerce terminés et validés.** L’utilisateur a confirmé la validation manuelle sur son iPhone. Voir le [bilan de la phase 4C](docs/phase-4c-commerce.md).

**Phase 4D — Alimentation, pouvoirs temporaires et interactions validés.** L’utilisateur a confirmé la validation complète sur son iPhone. Voir le [bilan de la phase 4D](docs/phase-4d-alimentation.md).

**Phases 5A.2 et 5A.3 terminées et validées sur iPhone.** Après l’approbation du moteur partagé en 5A.1, l’utilisateur a validé l’intégration du programme scolaire et les défis facultatifs de complétion et d’épellation avec Émilie. Voir le [bilan des phases 5A.2 et 5A.3](docs/phase-5a-education.md).

**Phase 5A.4 terminée et validée sur iPhone.** [Lecture et progression pédagogique](docs/phase-5a-education.md#phase-5a4) auprès d’Émilie. L’espace parent est reporté.

**Phase 5B terminée et validée sur iPhone.** Les [défis intégrés à l’aventure](docs/phase-5b-defis.md) précèdent les mathématiques. Les exercices libres d’Émilie restent accessibles.

**Phase 5C terminée et validée par l’utilisateur.** [Mathématiques interactives](docs/phase-5c-mathematiques.md) avec le moteur 0.3.0 et essais isolés du village.

| Phase | Livrable | Critères d'acceptation |
|---|---|---|
| 0 Fondations | Repo indépendant, Phaser/TS/Vite, scripts, CI, docs | Install/build/typecheck/tests réussis; scène vide démarre; aucun backend |
| 1 Prototype visuel | Petite zone Érables, Milo, caméra, joystick, tap-to-move, clavier, collisions | Rendu cohérent avec concepts; déplacements fluides, diagonales normalisées, obstacles contournés; UI safe-area; validation iPhone réelle avant suite |
| 2 Monde interactif | Dix PNJ des Érables et dialogues | Promenades, profondeur, approche au toucher, annulation au joystick et salutations |
| 3 Inventaire | Sac, collecte, pièces, coffres, outils et récolte | Piles correctes, dons uniques, récompenses persistantes et renouvellement en temps de jeu actif |
| 4 Maison | Grille mobilier, rangement, construction | Placement valide, rotation applicable, inventaire cohérent, accès porte, restauration après reload |
| 4C Commerce | Magasin de Mathi | Transactions confirmées, stock et solde sauvegardés ensemble |
| 4D | Alimentation et pouvoirs temporaires | Consommation depuis le sac, pouvoirs persistants en temps de jeu actif, mobilier interactif et porte automatique du jardin |
| 4E | Jardinage personnel | À définir |
| 4F | Cuisine et recettes | À définir |
| 4G | Agrandissement de la maison et décoration extérieure | À définir |
| 5B Défis intégrés | Priorité avant les mathématiques | Récoltes, fabrication, coffres et habitants, gains uniquement après réussite |
| 5C Mathématiques interactives | Huit familles de défis dans LesAventuresDeMilo | Répartition français et maths configurable, essais isolés en debug |
| [5D Progression](docs/phase-5d-progression.md) | Profil, 20 niveaux, cadeaux et décoration tactile | Terminée et validée sur iPhone |
| [5E Carte](docs/phase-5e-carte.md) | Terrain réel, trajets et guidage | Terminée et validée sur iPhone |
| [5F Carnet](docs/phase-5f-missions.md) | Sept missions d’apprentissage du village | Terminée et validée sur iPhone |
| [5G Sauvegarde](docs/phase-5g-sauvegarde.md) | Export et import JSON, nouvelle partie et copie de secours | Validée sur un seul iPhone réel. Restent à vérifier le transfert AirDrop entre deux iPhone et la restauration après désinstallation et réinstallation depuis l’écran d’accueil. |
| 5 Missions restantes | Dialogues, récompenses, pont | Progression persistante, choix cadeau, monde transformé, pas de récompense double |
| [6A Moteur narratif et prologue](docs/phase-6a-narration.md) | Trois outils dans l’ordre choisi, introduction de Za, carnet et dialogues audio | Terminée et validée par l’utilisateur sur iPhone réel, 9 points sur 9 réussis |
| [6B.0 Fondation multizone](docs/phase-6b0-multizone.md) | Village et aller-retour dans une clairière technique, gestion des ressources par zone | Kit graphique approuvé, validation du moteur sur iPhone réel en attente |
| [6B.1 Forêt des Érables](docs/phase-6b1-foret.md) | Carte de 144 × 100 tuiles, sentiers, repères et récoltes avec défis | Accès debug, validation iPhone en attente |
| [6B.2 Berges de la rivière](docs/phase-6b2-berges.md) | Carte de 96 × 100 tuiles, cascades animées, quais, moulin et récoltes à défi obligatoire | Validée par l’utilisateur sur iPhone réel |
| [6B.3 Prairie sauvage](docs/phase-6b3-prairie.md) | 150 × 80 tuiles, moulin animé, verger, étang et pâturage réservé | Validée par l’utilisateur sur iPhone réel |
| [6B.4 Ruines oubliées](docs/phase-6b4-ruines.md) | 102 × 80 tuiles, ponts, arches, cristaux et deux chambres secrètes | Validée par l’utilisateur sur iPhone réel |
| [6B.5 Sanctuaire secret](docs/phase-6b5-sanctuaire.md) | 80 × 48 tuiles, arbre ancestral, bassin, cascades et cercle de pierres | Validée par l’utilisateur sur iPhone réel |
| [6B.6 Passages et cartes locales](docs/phase-6b6-connexions.md) | Cinq liaisons à pied entre les six zones, cartes locales et accès aux quatre zones voisines avec les trois outils | Passages et cartes validés sur iPhone réel. Sanctuaire verrouillé en mode normal. |
| 6B.7 Carte régionale | Carte d’ensemble des six zones | Reportée |
| [6C.1 La carte déchirée](docs/phase-6c1-carte-dechiree.md) | Quatre fragments, défis, flèche directionnelle, assemblage tactile et retour chez Za | Validée sur iPhone réel |
| [6C.2 Les empreintes mystérieuses](docs/phase-6c2-empreintes.md) | Piste de Flo, pierre mystérieuse et tirage scolaire pondéré | Validée sur iPhone réel |
| 6B La carte déchirée | Première aventure du mystère des Érables | À venir |
| 7 Érables V1 | Missions du chapitre, 5 compagnons, pêche et soccer, économie | Parcours complet jusqu'à gare, exploration libre, aucune mécanique punitive |
| 8 Finition | Jour/nuit, météo, musique, PWA, performance | Tests iPhone, reprise fiable, offline après cache, audio contrôlable, lisibilité |
| 9 Flocons | Nouveau village, chalet, luge, neige | Voyage aller-retour, progression conservée, nouvelle mécanique; validation avant autres villages |

## Premier jalon concret
Phase 0 seulement : proposer structure, vérifier versions, créer squelette, scripts npm dev/build/test/typecheck/lint, test minimal et workflow CI. Ne pas produire tous les assets, quêtes ou menus. Phase 1 après accord : une zone représentative avec quelques arbres, chemin, maison et obstacles; sprites temporaires clairement identifiés si assets finaux indisponibles. Faire une passe artistique avant validation, pas de centaines d'assets. Tester tactile sur iPhone (joystick + action simultanés, rotation, interruptions, safe areas), tap et clavier. L'utilisateur décide si rendu et contrôles conviennent.

## Hors périmètre initial
Export/import, cloud, comptes, multijoueur, App Store natif, IA runtime, autres villages, contenu exhaustif. Préserver extensibilité sans développer ces fonctionnalités. Pas de modification de Milo Apprend.

## Découpage approuvé de la phase 1

La phase 0 reste limitée aux fondations. La fidélité aux maquettes officielles est
une exigence majeure et un critère d'acceptation de la phase 1.

| Sous-phase | Livrable |
|---|---|
| 1A | Déplacements, caméra, collisions et contrôles tactiles avec des ressources temporaires explicitement identifiées |
| 1B | Création et préparation de véritables ressources cohérentes avec la direction artistique; choix des outils et de la répartition de production avec l'utilisateur |
| 1C | Intégration dans une petite zone représentative du Village des Érables, visant la qualité visuelle des références |
| 1D | Validation visuelle, ergonomique et technique sur un véritable iPhone |

Les ressources temporaires ne deviennent pas définitives. Les dimensions des sprites,
des tuiles et la résolution interne ne sont pas figées avant le prototype graphique.
Tiled ou un autre éditeur sera évalué si cela facilite les villages détaillés et évolutifs.
Les essais iPhone sont possibles dès la phase 1 via le réseau local, sans attendre la PWA.
**Aucun passage à la phase 2 sans validation utilisateur de la qualité visuelle et de
l'expérience de jeu sur iPhone réel.**
