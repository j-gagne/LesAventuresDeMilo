# Architecture technique — proposition à valider au prototype

## Stack et limites
Projet indépendant TypeScript strict, Phaser, Vite, npm, GitHub Pages/PWA. Versions stables compatibles à vérifier au démarrage et verrouiller via lockfile. Node LTS compatible. Pas de backend, comptes, Supabase, IA distante, export/import ni synchronisation initialement. Pas de dépendance UI lourde sans justification; menus DOM accessibles ou scènes Phaser selon besoin. Ne pas modifier les dépôts Milo Apprend.

## Organisation proposée
```
src/
  game/scenes/          # boot, preload, monde, intérieur, overlays
  game/systems/        # input, movement, navigation, interaction, clock
  domain/              # état, inventaire, quêtes, économie, éducation
  services/            # sauvegarde, contenu, audio
  ui/                  # HUD, menus, parent
  content/             # définitions JSON, schémas, contenu de secours
public/assets/         # ressources de production uniquement
 tests/                # unitaires et navigateur
 docs/references/      # concepts, hors bundle public
```
Séparer logique pure et rendu. Identifiants stables pour zones, objets, quêtes, NPC, coffres, compétences. Définitions de contenu séparées de l'état joueur. Événements typés, pas de singleton global mutable non contrôlé. Une source de vérité, pas de sauvegarde d'objets Phaser.

## Monde et contrôles
Tilemaps avec couches terrain, obstacles, objets, décoration et profondeur; collisions aux pieds. Caméra suit joueur, bornes de zone, zoom validé mobile. Transitions explicites et points d'arrivée. Déplacement normalisé diagonal, vitesse indépendante du framerate. Joystick multitouch avec pointer ID, deadzone, annulation sur pointercancel/blur; clavier WASD/flèches et interaction. Tap sol : grille navigable + A* (ou équivalent testé), pas de traversée de coins bloqués; destination inaccessible traitée sans boucle. Tap objet : chemin vers case adjacente, interaction unique à portée; joystick ou nouveau tap annule action en attente. UI capture ses événements, pas de déplacement derrière un menu. Mettre à jour navigation après restauration du monde. Compagnon ne bloque pas joueur.

## Écran mobile
Responsive paysage, safe-area CSS, canvas dimensionné selon viewport réel; éviter zoom navigateur et scroll dans zone de jeu uniquement. Ne pas dépendre du verrouillage orientation iOS : afficher une invitation à tourner en portrait. Gérer resize, reprise, interruptions audio, multitouch. PWA et offline après premier chargement à valider; service worker versionné, base path GitHub Pages correct. Cible 60 FPS sur iPhone réel, ajuster effets et atlas selon mesures; aucun engagement sans mesure. Pause simulation quand document masqué.

## Sauvegarde
IndexedDB via interface SaveRepository (load/save), format JSON sérialisable, schemaVersion, migrations et validation. État : position/zone, inventaire, monnaie, vêtements, maisons/mobilier, quêtes, transformations, coffres, compagnon, temps virtuel, bonus, réglages et résultats pédagogiques. Transactions logiques atomiques (récompense + mission terminée, achat + débit, coffre + contenu), autosave après actions importantes et checkpoints de déplacement; ne pas compter sur unload. Écriture atomique, dernier état valide de secours, erreurs visibles, aucun reset silencieux. Tester rechargement, migration, données invalides, quota et double attribution. Prévoir format portable et couche de stockage interchangeable, mais **ne pas implémenter export/import, UI associée, cloud ou comptes**. Données locales effaçables par navigateur; aucune garantie de récupération. Pas de données personnelles inutiles.

## Contenu et pédagogie
Adaptateur lecture vers schéma réel de MiloApprend-Content (inspecter dépôt et URL avant intégration; ne pas supposer contrat). Validation stricte, version du contenu, cache dernier valide + fallback embarqué; échec réseau ne bloque pas jeu. Maths JSON indépendant, générateurs déterministes testables, difficulté par compétence. Challenge engine : consigne, présentation, validation, aide, résultat; historique local, sélection espacée, pas de dépendance à progression narrative. Pas de collecte distante. Parent : accès protégé des erreurs enfant, pas présenté comme sécurité forte. Audio fixe préproduit si disponible, synthèse vocale française pour contenu dynamique, gestion indisponibilité et bouton répéter. Débloquer audio sur geste utilisateur; ne pas lire la réponse par erreur.

## Qualité et déploiement
Tests unitaires des règles pures, intégration sauvegarde, navigateur Playwright pour parcours, viewport mobile et clavier; simulation WebKit utile mais ne remplace pas iPhone réel. CI : install reproductible, typecheck, lint, tests, build, validation contenu. Déploiement Pages uniquement après succès; vérifier chemins relatifs et mise à jour PWA. Assets avec manifeste de provenance/licence. Aucun secret, photo originale, sauvegarde personnelle ou fichier .env dans Git. README avec commandes exactes après initialisation. Pas de création de service externe sans accord.
