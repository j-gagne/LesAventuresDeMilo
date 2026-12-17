# Phase 1B.2 — Calibration du Village des Érables

L’utilisateur a validé sur iPhone les proportions, les graphismes, la profondeur,
les déplacements et le zoom actuel. Aucun relevé chiffré de performances sur iPhone
n’a été communiqué pour cette zone. Les résultats de la phase 1A concernent un autre terrain.

La scène réutilise le personnage définitif et la caméra au zoom 1. Le sol combine
l’atlas 32 × 32 et huit décorations sans collision. Les objets sont triés selon
leur point de contact au sol, sur le même axe que les pieds de Milo. Les deux
aperçus du kit restent hors du build. Le terrain technique reste accessible avec
`?map=movement-test`.

## Enquête sur le trajet derrière l’érable

Lors du premier passage complet en série, 103 scénarios sur 104 ont réussi.
WebKit mobile sous un sous-chemin a enregistré la bonne destination (725, 556)
puis Milo s’est arrêté à (745.855, 562.537). Les 12 répétitions ciblées suivantes
ont réussi. La trace initiale ne contient pas la cause de l’annulation.

Un test unitaire rejoue le segment direct depuis (993, 640). Après 84 pas à
60 Hz, Milo se trouve exactement à la position signalée, à la précision affichée.
Il peut terminer le trajet sans collision. Une interruption de 350 ms à cet instant
annule la commande et laisse Milo immobile à cette position.

Dans WebKit mobile simulé, une pause délibérée de 350 ms sur le thread principal
a également interrompu le trajet. Dix passages instrumentés consécutifs sans pause
ont atteint la cible avec la destination vérifiée. Un intervalle supérieur à
250 ms entre deux mises à jour est donc une explication plausible. Une perte de
focus ou un redimensionnement peuvent également annuler la commande. L’événement
initial exact reste indéterminé.

Les règles de jeu, le seuil d’interruption et les délais des tests restent inchangés.
Le test navigateur vérifie aussi les deux coordonnées demandées avant de contrôler
l’arrivée exacte, l’arrêt et la collision au retour vers le tronc.

## Bilan local de finalisation — investigation interrompue à la demande de l’utilisateur

Les 56 tests unitaires, le typage, le lint, les deux builds et les validations
du contenu et des distributions ont réussi. Les deux passages complets de
finalisation ont donné 93/104 avec traces et 96/104 sans traces. Le scénario
des Érables a réussi dans les quatre configurations lors de ces deux passages.
Des échecs intermittents persistent sur d’autres scénarios de déplacement,
de gestes et d’animation. Les six dernières vérifications ciblées en processus
WebKit séparés sans trace ont réussi. Le dernier passage global a été interrompu.

Les ralentissements observés en simulation peuvent provoquer un arrêt anticipé
ou une commande ignorée. Si une interruption similaire survient sur appareil,
il pourrait être nécessaire de redonner la commande. Aucun incident de ce type
n’a été signalé lors de la validation sur iPhone. La cause initiale reste incertaine.
L’utilisateur a officiellement validé la phase 1B.2 et accepté le risque résiduel
des échecs intermittents sous WebKit. L’investigation est close pour ce jalon.
