# Phase 6A — Moteur narratif et prologue

## Parcours de Milo

Dans **Missions**, ouvrir **Histoire principale**. Milo obtient sa hache auprès de Za, sa pioche auprès de Jo et son arrosoir auprès de Flo. Ces trois missions sont ouvertes simultanément. Le carnet indique le nombre d’outils obtenus. **Suivre** affiche un rappel dans le village et **M’y conduire** ouvre la carte sur la destination.

Avec les trois outils, le chapitre **Le mystère des Érables** apparaît. La mission **Une nouvelle de Za** invite à écouter Za. Si Za remet le dernier outil, **Suite** permet d’enchaîner directement après le don. Les trois messages se confirment avec **Suite** puis **Terminer**. Fermer la conversation avant la fin conserve le message à reprendre. Une fois l’introduction terminée, Milo peut explorer librement et jouer aux missions secondaires. La première aventure, **La carte déchirée**, est réservée à la phase 6B.

Le haut-parleur relit le message actuel. Le carnet lit la consigne sélectionnée et permet de la réécouter. Le guide peut rappeler une consigne suivie. La synthèse vocale utilise la langue et la vitesse du programme éducatif. Le texte reste lisible si aucune voix n’est disponible.

## Décisions pour la phase 6

- L’histoire principale est linéaire après le prologue. Les missions secondaires restent libres et ne conditionnent pas l’accès à l’histoire.
- Flo et Za ont une importance narrative équivalente. Sophie accompagne les apprentissages. Jo proposera des échanges d’objets rares.
- Un seul dinosaure sera découvert pendant l’histoire comme premier compagnon. Une collection pourra venir plus tard, avec un seul compagnon actif à la fois.
- Les zones secrètes seront découvertes progressivement. Certaines aventures proposeront un choix de récompenses.
- Au moins 50 % des activités doivent être éducatives. Toute récompense liée à une activité éducative nécessite sa réussite. Aucun échec ne coûte de progression. Aucune limite de temps, pénalité ou restriction de réécoute.

Ces décisions remplacent les propositions antérieures contradictoires du document de conception. Les futures zones, échanges, aventures et compagnons restent hors de la phase 6A.

## Architecture et sauvegardes

Les chapitres, aventures, catégories, prérequis, objectifs, textes et effets sont réunis dans `src/content/journey.ts`. Le carnet, la carte et les conversations utilisent le même état `Journey`. Le domaine lit les preuves de la partie pour les outils, récoltes, fabrications et décorations. Il conserve les identifiants des sept missions existantes. Les états sont verrouillée, disponible, en cours, prête à terminer et terminée. Une mission verrouillée reste masquée. Le dernier message de Za attend une confirmation explicite.

Les objectifs de dialogue sont ordonnés. Le bouton transmet l’identifiant du message affiché. La transaction confirme uniquement l’étape encore attendue pour cet habitant. Les objectifs éducatifs peuvent référencer la clé stable d’une action. Seul le chemin de réussite de son ticket fait avancer cet objectif. Les activités libres déjà accomplies conservent leur progression historique.

Les effets de type événement, zone ou interaction se déduisent des missions terminées. Le premier événement indique que Za a terminé son introduction. Le domaine peut attribuer un prix automatique ou vérifier un choix parmi des prix définis. La décoration conserve son bouquet. L’introduction ne donne ni objet ni monnaie. Aucun choix de récompense ni accès à une zone future n’est proposé dans ce prologue.

La sauvegarde locale v2 et le [fichier portable v1](phase-5g-sauvegarde.md) conservent leurs versions. Le champ facultatif `data.game.journey.steps` contient les identifiants des messages confirmés. Son absence signifie qu’aucun message n’a été confirmé. La vérification des étapes rejette les identifiants inconnus, répétitions, sauts, prérequis manquants et fins incohérentes. Une ancienne partie est réconciliée à partir des outils présents, sans second don. Une nouvelle partie repart du prologue. Une restauration reprend l’état de la copie. Utiliser la version 6A ou ultérieure sur l’appareil destinataire pour lire les nouvelles étapes.

## Validation physique réussie sur iPhone

L’utilisateur a confirmé la réussite des neuf points de validation sur son iPhone. La partie existante reconnaît les outils déjà obtenus. Une nouvelle partie présente les trois missions initiales. L’histoire reste verrouillée jusqu’au troisième outil, puis devient accessible.

L’utilisateur a également validé la lecture automatique et la réécoute des dialogues, la reprise après interruption, la réécoute des consignes dans le carnet, la distinction entre missions principales et secondaires et l’ergonomie sur iPhone.

## Procédure de vérification sur iPhone

1. Conserver d’abord un export de la partie actuelle. Utiliser une origine de test pour démarrer une nouvelle partie.
2. En paysage, contrôler les boutons permanents, les deux catégories du carnet et l’absence du mystère avant le troisième outil. Écouter puis réécouter les consignes. Rejoindre un guide par la carte.
3. Obtenir deux outils et vérifier que le troisième reste libre. Essayer une activité secondaire. Fermer puis rouvrir une conversation et contrôler que la voix s’arrête.
4. Obtenir le dernier outil. Écouter Za, réécouter une phrase, avancer, fermer, puis recharger. Reprendre le message en attente. Vérifier le volume, la vitesse et l’absence de voix simultanées sur l’appareil.
5. Terminer l’introduction et reparler à Za. Vérifier le message d’attente et l’absence de nouvelle récompense. Exporter, importer sur une autre origine et vérifier les outils, le carnet et la reprise. Sur la partie d’essai, vérifier aussi **Nouvelle partie** puis **Restaurer la copie de secours**.
