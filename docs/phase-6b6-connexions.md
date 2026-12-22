# Phase 6B.6 — Passages et cartes locales

L’utilisateur a validé les passages et cartes locales sur iPhone. La carte régionale (6B.7) est reportée.

## Essai en paysage

1. Ouvrir le jeu avec `?debug=1`. Si nécessaire, utiliser **Retour au village**. Dans **Mesures**, toucher **Ouvrir tous les passages**, puis masquer le panneau. Les boutons portant directement un nom de zone restent des raccourcis de diagnostic.
2. Ouvrir **Carte**. Les flèches vertes et les premières entrées de **Choisir un lieu** signalent les passages. Sélectionner **Forêt des Érables** puis **Y aller →**. Milo doit marcher jusqu’au panneau et apparaître de l’autre côté après le fondu. Relâcher le joystick, vérifier qu’il reste sur place, puis revenir en marchant sur la flèche ou en touchant le panneau.
3. Essayer les autres sorties du village. Vérifier sur chaque carte le titre, le point vert de Milo, le zoom, le glissement et les trajets vers un repère ou une récolte. Au village, vérifier les habitants et les indicateurs de missions.
4. Depuis la forêt, sélectionner le passage du nord-est. Recharger dans le sanctuaire avec le même paramètre. La position doit être conservée et l’ouverture temporaire désactivée. Le trajet inverse reste disponible. Comparer le sac et les défis en attente après les allers-retours.
5. Ouvrir le jeu sans paramètre. Avec la hache, la pioche et l’arrosoir, vérifier les quatre sorties du village. Le sanctuaire reste invisible. Le mode debug partage la partie locale. Les récoltes et les réponses aux défis restent réelles.

## Liaisons

| Départ | Passage | Arrivée |
| --- | --- | --- |
| Village des Érables | Nord, entre les ateliers | Sud de la forêt |
| Village des Érables | Ouest de la rue principale | Est des berges |
| Village des Érables | Sud de la promenade | Nord de la prairie, près de l’arche |
| Village des Érables | Est, après le pont | Ouest des ruines |
| Forêt des Érables | Nord-est, derrière l’arche | Sud-ouest du sanctuaire |

## Accès et sauvegarde

`src/domain/passages.ts` définit les deux extrémités, l’orientation et les points d’arrivée en retrait. La condition `tools` ouvre la forêt, les berges, la prairie et les ruines dès que les trois outils figurent dans l’inventaire, y compris pour les anciennes parties. La condition `adventure` du sanctuaire exige un déverrouillage narratif de type `area` portant son identifiant. Aucune mission actuelle ne l’accorde. Les chemins de retour vers la zone parente restent praticables. Le sanctuaire est absent des passages du village et de la carte de la forêt tant que son accès est verrouillé. L’option de test vit uniquement en mémoire pour la page debug.

Le changement de zone bloque les commandes, enregistre le temps de jeu, prépare les textures et enregistre la destination dans IndexedDB avant le redémarrage de la scène. En cas d’échec de chargement ou d’écriture, Milo reste dans la zone de départ. Les arrivées sont à distance du déclencheur. Un trajet automatique qui ne fait que croiser un passage ne change pas de zone.

La reprise locale conserve le format `zone.v1`. Si l’accès est verrouillé en mode normal, Milo reprend au point de retour du village. Les anciennes parties sans cette clé démarrent au village. Une restauration depuis un fichier de sauvegarde reste prioritaire. Les passages et l’option de test n’ajoutent aucun champ aux fichiers portables.

La carte locale réutilise le terrain, les images et les ressources de la scène active. Elle ne charge aucune autre zone. La carte du village garde ses habitants, ses missions et ses cadeaux.
