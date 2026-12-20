# Phase 3C — Outils et récolte

L’utilisateur confirme avoir validé toutes les fonctionnalités et animations sur son iPhone.

## Fonctionnement

| Don unique | Action | Ajout automatique au sac | Délai en jeu actif |
|---|---|---|---|
| Hache de Za | Trois coups sur un érable, puis souche | 2 bûches et 1 fagot de branches | 90 s avant repousse |
| Pioche de Jo | Trois coups sur un rocher, fissures progressives | 2 pierres ou 1 minerai de fer selon le site | 60 s avant renouvellement |
| Arrosoir de Flo | Arroser la terre puis récolter à maturité | 1 fruit ou légume | 30 s de croissance |

Les réglages et les récompenses sont regroupés dans `src/content/harvest.ts`.
Le toucher lance l’approche. Le bouton contextuel ou la touche T déclenche
l’action. Le sac, les dialogues et la mise en arrière-plan suspendent les délais.

## Sauvegarde et rendu

La sauvegarde v2 accepte un champ facultatif `harvest` indexé par ressource.
Il conserve les coups, l’échéance et la révision qui empêche de répéter une
action déjà enregistrée. La migration v1 existante reste compatible.
Les outils sont enregistrés dans le sac et les délais utilisent l’horloge des coffres.

Les trois planches et neuf états visuels proviennent du kit phase 3C fourni.
Les manifestes de `art/incoming/outils/` définissent les ancrages et les images
d’impact. Les cellules de 96 × 96 px sont ancrées en (48, 80) aux pieds de Milo.
Les quatre directions utilisent la tenue de base. Le jeu retrouve ensuite les
poses d’attente existantes. Les effets sonores sont synthétisés avec Web Audio.

## Vérifications avant validation sur appareil

Le typage, le lint, le build, la validation du contenu et 15 tests unitaires ciblés
ont réussi. Un scénario Playwright dans Chrome a vérifié le cadeau de Za,
l’approche tactile, les trois coups et le contenu du sac après rechargement.
