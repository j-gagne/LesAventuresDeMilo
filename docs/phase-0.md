# Phase 0 — décisions et limites

## Décisions approuvées

- Phaser 4.3.0, TypeScript 6.0.3, Vite 8.4.4, Vitest 5.1.2, Playwright 1.66.0.
- Node 24.21.0 et npm 12.1.0 conservés; aucune modification globale du poste.
- WebGL; iOS 16.4 minimum **provisoire**, à vérifier sur appareil réel.
- Scène vide, outils, tests, CI et documentation uniquement.
- Hébergement statique interchangeable; GitHub Pages reste une option.
- Sauvegarde et hors ligne documentés, sans implémentation ni dépendance dédiée.
- Aucun backend, compte, Supabase, API IA, export/import ou synchronisation.

TypeScript 6.0.3 satisfait la plage déclarée par typescript-eslint 8.76.0
(`>=4.8.4 <6.1.0`). L'adoption de TypeScript 7 attendra la compatibilité des outils.
Les dépendances directes sont exactes; les transitives sont verrouillées par le lockfile.

## Frontières à préserver

| Module futur | Responsabilité et dépendances |
|---|---|
| `domain/` | Règles et état sérialisable; pas de Phaser, DOM ou stockage |
| `content/` | Définitions immuables, identifiants stables; séparées de l'état joueur |
| `game/` | Rendu, scènes et contrôle du monde; applique les résultats des règles |
| `ui/` | Présentation et saisie; ne possède pas une seconde copie de l'état |
| `services/` | Adaptateurs de stockage, contenu et audio |

Le point d'entrée compose les services quand ils deviennent nécessaires.
Pas de singleton mutable global applicatif, conteneur d'injection, ECS ou moteur de
plugins ajouté par anticipation. Les scènes ne doivent pas accumuler les règles métier.
Un village apporte ses cartes, définitions et ressources; les interactions communes
restent partagées. Une nouvelle mécanique peut demander un module ciblé.

Le seul manifeste actuellement défini concerne **nos ressources graphiques et audio**.
Il ne représente pas le contrat de MiloApprend-Content. Ce dernier devra être inspecté
en lecture seule au moment de l'intégration pédagogique, avec adaptateur et fallback.

## Écran et cycle de vie

Le canvas suit la taille disponible via Phaser RESIZE et un ResizeObserver sur son
conteneur. CSS prend en compte `100dvh` et les quatre zones sûres. Un panneau portrait
invite à tourner l'appareil sans dépendre du verrouillage d'orientation.
Le zoom tactile est limité par `touch-action` à la surface du jeu; la balise viewport
n'interdit pas globalement le zoom utilisateur.

Le canvas de cette scène vide suit les pixels CSS : ce réglage technique n'est pas
une résolution artistique définitive. Les dimensions de tuiles, sprites, atlas et le
zoom du monde seront validés pendant le prototype graphique. Les effets et la densité
de rendu seront ajustés par mesure. Aucun engagement de 60 FPS n'est tiré de la scène vide.

Phaser gère la suspension de sa boucle quand le document est masqué. Le futur temps
virtuel ne devra pas rattraper le temps passé hors jeu. Le nettoyage du démarrage
déconnecte l'observateur et détruit le canvas lors du remplacement de module Vite.
L'audio est désactivé pour cette phase, sans gestionnaire audio anticipé.

## Sauvegarde future — contrat, pas de code en phase 0

- Interface asynchrone `SaveRepository` avec chargement et écriture; IndexedDB comme
  premier adaptateur.
- Enveloppe JSON sérialisable, `schemaVersion` explicite et validation avant utilisation.
- Migrations successives testées; version future inconnue signalée sans écrasement.
- État et dernière sauvegarde valide écrits dans une transaction; aucune sauvegarde
  d'objets Phaser ni d'instances de classes métier.
- Transactions métier atomiques avant persistance : récompense et mission, achat et
  débit, coffre et contenu; tests anti-doublon lors des phases concernées.
- Écritures après actions importantes et checkpoints; ne pas compter sur `unload`.
- Erreurs de quota, données invalides et stockage indisponible visibles; aucun reset silencieux.
- Format et stockage séparés pour permettre une extension future, sans API ni UI
  d'export/import ou cloud aujourd'hui. Aucun schéma complet d'état n'est inventé maintenant.

Le stockage navigateur est local à une origine et peut être effacé. Un changement
d'adresse d'hébergement ne transporte pas automatiquement une sauvegarde.

## Hors ligne futur — contrat, pas de service worker en phase 0

L'application actuelle charge tout depuis son hébergement, sans CDN ni service
externe au runtime. Elle **ne garantit pas le démarrage hors ligne**.

La phase 8 ajoutera un service worker versionné : précache de l'application et des
ressources choisies, cache contrôlé des zones, mise à jour cohérente de l'ensemble
code/assets et absence de rechargement forcé pendant une partie. Une zone non téléchargée
ne peut pas être promise hors ligne; ce périmètre devra être visible et testé.
Le cache pédagogique (phase 6) restera distinct : dernier contenu valide et fallback
embarqué, sans bloquer le jeu en cas de réseau indisponible.

Les versions du cache applicatif, du contenu et de la sauvegarde sont indépendantes.
Une mise à jour de service worker ne doit jamais effacer les sauvegardes.
Les tests futurs couvriront rechargement hors ligne, mise à jour depuis une ancienne
version, interruptions et ressources manquantes, sur iPhone réel également.

## Distribution et validation

Le build par défaut utilise `./`. Les URL dynamiques Phaser respectent la base Vite;
un deuxième build vérifie `/LesAventuresDeMilo/` sans l'imposer comme destination.
Le serveur de preview sur Wi-Fi privé suffit pour tester sur iPhone dès la phase 1.
Voir le README pour les commandes; aucune PWA ni publication n'est nécessaire.

La CI utilise Node 24.21.0, npm 12.1.0, `npm ci`, typecheck, lint, tests unitaires,
validation du manifeste, deux builds, contrôle de distribution et Chromium/WebKit.
Les actions GitHub sont épinglées par SHA et les permissions limitées à la lecture.
Le workflow ne déploie rien. Les exécutions Linux de la
[pull request #1](https://github.com/j-gagne/LesAventuresDeMilo/actions/runs/49864706185)
et du [push initial](https://github.com/j-gagne/LesAventuresDeMilo/actions/runs/49864651248)
ont réussi. Les résultats de chaque commit restent consultables dans GitHub Actions.

Les vérifications automatisées WebKit sur Windows ne testent ni Safari 16.4 exact,
ni les encoches réelles, ni les contraintes mémoire, thermiques et tactiles d'un iPhone.
Ces éléments feront partie du jalon 1D. La fidélité aux références est un critère
d'acceptation majeur, et les ressources temporaires ne pourront pas devenir définitives.
