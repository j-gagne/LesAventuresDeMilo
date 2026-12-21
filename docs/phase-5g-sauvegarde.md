# Phase 5G — Ma partie

## Garder une partie avant de supprimer le jeu

1. Dans le village ou dans la maison, toucher le portrait de Milo, puis **⚙ Paramètres**.
2. Choisir **Exporter ma partie**. Sur iPhone, sélectionner **Enregistrer dans Fichiers** et choisir un dossier indépendant de l’application, ou envoyer la copie par AirDrop. Sur ordinateur, retrouver le JSON dans Téléchargements.
3. Vérifier que le fichier est bien présent et accessible. En cas d’annulation, recommencer ou choisir **Télécharger le fichier**. Une demande de téléchargement ne garantit pas que le système a conservé le fichier.
4. Avant de supprimer quoi que ce soit, tester **Importer une partie** sur le deuxième appareil, vérifier le comparatif et annuler si l’on souhaite seulement vérifier le fichier.

La copie de secours dans le jeu peut disparaître quand on supprime l’application ou les données du navigateur. Seul un fichier conservé à part permet alors de retrouver la partie. Le fichier contient l’historique scolaire en clair. Garder ce document privé.

## Transférer ou réinstaller sur iPhone

Ouvrir le jeu dans le contexte à utiliser ensuite, par exemple depuis l’icône réinstallée sur l’écran d’accueil. Safari et cette icône peuvent avoir des espaces de stockage distincts. Ouvrir **Ma partie → Importer une partie**, parcourir Fichiers ou iCloud Drive et choisir le JSON. Pour un transfert hors ligne, disposer au préalable du fichier sur l’appareil. Le jeu doit être chargé. Le démarrage hors connexion de l’application entière reste hors du périmètre 5G.

Comparer les dates, niveaux, étoiles, pièces et missions. La date actuelle est celle de la capture à l’ouverture des paramètres. **Continuer** demande un calcul à un adulte. **Remplacer ma partie** valide le remplacement intégral et recharge le jeu. **Annuler** laisse la partie intacte. Fermer les autres onglets du jeu avant un transfert et les recharger ensuite.

**Nouvelle partie** propose l’export avant de demander **Oui, recommencer**, puis le calcul et **Effacer et recommencer**. Cette opération remet aussi à zéro les exercices. Pour revenir en arrière, utiliser **Restaurer la copie de secours** et vérifier le comparatif. Chaque remplacement réussi, restauration comprise, conserve une seule copie locale de la partie précédente. Un échec de transaction préserve également la copie antérieure.

## Format portable v1

Le nom proposé suit Milo-YYYY-MM-DD-HHmmss.json en heure locale. Le document JSON UTF-8 est limité à 5 Mio.

| Champ | Contenu |
| --- | --- |
| format | les-aventures-de-milo |
| schemaVersion | 1, version du conteneur |
| gameVersion | Version du package du jeu, actuellement 0.0.0 |
| exportedAt | Date ISO 8601 UTC de la capture |
| data.game | Save v2 avec horloge active en millisecondes, échéances des pouvoirs, cultures et coffres, récoltes, sac, monnaie, collectes, maison, progression, cadeaux, missions, indicateurs et tickets de défi |
| data.position | Coordonnées extérieures, coordonnées intérieures facultatives et orientation. La présence de inside désigne la maison. |
| data.practice | Statistiques v1 par activité, compétence et identifiant de contenu, avec compteurs et date de dernière pratique |

Les échéances s’expriment dans le temps actif de la partie. Le délai de transfert ne les raccourcit pas. La position est capturée à la pause et reprise au premier démarrage après le remplacement. Les rechargements ordinaires conservent le comportement antérieur. Les trajets en cours, animations et menus sont temporaires. Il n’existe pas encore de préférence personnelle persistée séparément.

Le jeu utilise la base IndexedDB aventures-milo, magasin saves. Seules la clé local et les entrées education.v1: sont des données persistantes de jeu à transférer. La file d’accès attend les écritures déjà demandées. Une transaction lit l’ensemble. Le remplacement vérifie la révision du comparatif, écrit backup, remplace local et l’historique, prépare resume et change la génération dans stamp, en une transaction. Les anciennes sessions 5G ne peuvent plus écrire. Les clés techniques, la copie précédente et le cache localStorage du programme scolaire restent hors du fichier. Le transfert n’émet aucune requête réseau. Le chargement habituel du programme scolaire est indépendant.

parseArchive dans src/domain/portableSave.ts est le point d’entrée des futures migrations. Une version inconnue est refusée avant écriture. Les champs et relations sont contrôlés avec le catalogue du jeu. Les identifiants pédagogiques historiques sont contrôlés syntaxiquement pour rester lisibles après une évolution du programme. Un défi en attente conserve son tirage et doit être résolu avec le programme disponible. Aucun résultat de défi importé ne déclenche de paiement. Le JSON local n’est pas signé. La validation et le calcul parental protègent des erreurs et des manipulations accidentelles, sans garantir l’authenticité d’un fichier réécrit volontairement.

## Validation physique réussie

L’utilisateur a validé la phase 5G sur un seul iPhone réel. Les essais automatisés entre deux origines et sous WebKit mobile sont distincts de cette validation.

## Validations futures sur appareil réel

- **AirDrop entre deux iPhone.** Exporter la partie sur le premier iPhone, envoyer le fichier par AirDrop au second, puis l’importer. Comparer la position, les récompenses, les défis en attente et la progression pédagogique sur les deux appareils.
- **Restauration après réinstallation.** Exporter une partie d’essai et vérifier la copie hors de l’application. Désinstaller l’application de l’écran d’accueil, la réinstaller depuis Safari et la lancer depuis son icône. Importer le fichier et vérifier la reprise de la partie.

Le partage natif dépend du navigateur et du contexte sécurisé. Sur un réseau local en HTTP, utiliser le téléchargement si le partage est indisponible.
