# Phase 1B.1 — intégration de Milo

**Phase terminée sur `codex/phase-1b1-milo`.** L’utilisateur a validé visuellement la marche v2 dans les quatre directions en jeu. Ces animations sont définitives.

## Marche v2

Le README de milo-animations-v2.zip et les 40 PNG individuels sont conservés
dans art/source/milo avec la planche v2 originale. Les fichiers individuels
suivent la convention du projet, numérotés à partir de 00. Aucun GIF distribué.
La planche de 800 × 320 contient quatre rangées de dix cellules de 80 × 80.
Les séquences de marche sont 2–9, 12–19, 22–29 et 32–39 dans l'ordre sud,
est, nord et ouest. La cadence de référence est de 10 images/s en boucle.

Les huit poses d'attente v2 ont le même masque alpha que les anciennes mais
des couleurs différentes. Pour préserver les poses originales sans retoucher
les fichiers, la texture milo.idle reprend la planche de art/incoming/milo
(indices 0–1, 8–9, 16–17 et 24–25) à 2 images/s. Les deux textures sont
filtrées au plus proche voisin. L'ancrage reste à (40, 72) et l'empreinte
physique à 24 × 16. Les variations de hauteur pendant la marche sont conservées.

À pleine vitesse (185 unités/s), une boucle de 0,8 s correspond à 148 unités
sur terrain libre. La cadence reste fixe quand le joystick réduit la vitesse.
Sur Chromium, les boucles observées ont duré de 809 à 817 ms, sans redémarrage prématuré.

## Vérifications locales de la version validée

Les 52 tests unitaires et les 100 tests Playwright ont réussi. La suite navigateur couvre Chromium et WebKit mobile à la racine et sous un chemin imbriqué. TypeScript, lint, validation du manifeste, les deux builds et le contrôle des fichiers distribués ont réussi.

## Essai manuel

Ordinateur : `npm run dev`. iPhone sur le même Wi-Fi privé : `npm run build`, puis
`npm run preview:lan`; ouvrir l'adresse Network dans Safari, éventuellement avec
`/?debug=1`. Arrêter le serveur avec Ctrl+C après l'essai.

- Vérifier visage, tenue, quatre orientations et lisibilité à taille réelle.
- Observer pieds, oscillations, contours et éventuels halos sur le terrain.
- Alterner attente/marche et diagonales : pas de redémarrage permanent du cycle.
- Tester joystick, tap autour d'obstacles, clavier, rotation et interruption.
- Vérifier alignement pieds/empreinte avec le diagnostic, puis fluidité sans panneau.

Aucun essai physique iPhone effectué par Codex; aucune nouvelle mesure de 60 FPS
n'est revendiquée. Les décors restent temporaires.
