# Phase 3A — Mon sac, collecte et sauvegarde

**Phase 3A officiellement validée par l’utilisateur**, y compris les rôles de Flo au verger et de Za sur la place centrale.

La branche part de la fusion de la PR #6 (55a429c). La carte principale contient
11 points de collecte fixes, chacun identifié indépendamment de ses coordonnées.
Les objets ne réapparaissent pas après rechargement. Les quantités et emplacements
sont des choix de prototype. Aucune transaction commerciale ni utilisation
d’objet n’est disponible.

## Données

- Les 52 PNG du kit sont intacts. Le catalogue français et les descriptions
  sont dans `src/content/catalog.ts`. Les descriptions sont proposées pour cet essai.
- Les 18 cases de la maquette se prolongent par défilement vertical. Un sac neuf
  est vide. Seuls les objets possédés apparaissent. Les pièces ont un solde unique
  dans l’en-tête. La pile de pièces est une variante visuelle.
- Chaque collecte valide les données et écrit en une transaction IndexedDB les
  quantités, le solde et les identifiants ramassés. Le retour visuel de succès
  attend la fin de cette transaction. La version 1 du document est indépendante
  du catalogue et des coordonnées. L’interface SaveRepository isole le stockage.
- En cas de version incompatible ou d’erreur de lecture, la collecte reste
  indisponible. Une erreur d’écriture laisse l’objet sur le terrain.
  Aucune réinitialisation silencieuse, synchronisation ou fonction d’export.
- Le stockage dépend de l’origine (protocole, adresse et port), du navigateur
  et de l’appareil. Effacer les données du site ou quitter une session privée
  peut supprimer le sac. La position de Milo et les PNJ ne sont pas sauvegardés.

## Habitantes des Érables

Za propose une devinette sur la place centrale. Flo parle des abeilles et des
fleurs au verger, de l’autre côté du pont. Leurs portraits et animations restent
inchangés. Les trois tests unitaires des habitants et le scénario tactile de la
place sous WebKit mobile simulé ont réussi après ce changement.

## Validation sur iPhone

1. Ouvrir le village en paysage dans Safari en navigation normale. Ramasser les
   branches près de la fontaine et attendre la confirmation.
2. Toucher la pomme puis la pièce vers l’est. Ouvrir « Mon sac » et vérifier le
   solde, les quantités, la sélection et les filtres. Les PNJ doivent rester figés.
3. Fermer le sac, se déplacer vers le pont et ramasser une pierre et les feuilles.
   La promenade sud offre une autre pierre pour vérifier l’empilement.
4. Fermer l’onglet et rouvrir exactement la même adresse. Vérifier que le contenu
   est conservé et que les objets déjà pris ont disparu.

## Contrôles ciblés

Quatre tests unitaires réussis. Les deux scénarios navigateur ont réussi sous
Chromium à la racine et WebKit mobile simulé sous un sous-chemin (quatre passages).
Ils couvrent la collecte, le filtrage, la pause, la réouverture et le refus d’une
version inconnue. Le port 4173 servait déjà la prévisualisation locale. Chromium
a utilisé le port 4193 pour ces tests. Typage, lint, validation des ressources,
deux builds et validation des distributions réussis. La suite complète n’a pas
été lancée. Aucun diagnostic des échecs CI antérieurs.
