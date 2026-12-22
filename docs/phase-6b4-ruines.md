# Phase 6B.4 — Ruines oubliées

L’utilisateur a confirmé la validation physique de la phase 6B.4 sur iPhone.

La zone de 102 × 80 tuiles de 32 px reprend la composition de la maquette `references/cartes/04-ruines.png`. La rivière et ses cascades longent l’ouest du site. Deux ponts de pierre rejoignent le parvis à la feuille d’érable. À l’est, un escalier mène à l’arche de lierre et à l’autel. Deux chambres restent libres pour les futures énigmes. Les cristaux sont des repères lumineux décoratifs.

## Essai sur iPhone en paysage

L’accès est temporaire. Le mode debug utilise la partie locale. Avant l’essai, on peut l’exporter au village depuis **Profil → Paramètres**.

1. Ouvrir le jeu avec `?debug=1`, revenir au village si nécessaire, puis toucher **Mesures → Ruines oubliées**.
2. À gauche du départ, toucher le rocher avec la pioche de Jo. Quitter le défi, vérifier le sac et recharger la page. Reprendre le défi et vérifier que la récompense arrive une seule fois. Essayer aussi la hache de Za sur un érable vert. Les sept rochers et trois érables exigent un défi à chaque récolte.
3. Dans **Mesures → Marcher vers…**, essayer les deux ponts, la place des symboles, l’arche ancienne et l’autel oublié. Traverser les arches au toucher. Vérifier le passage de Milo derrière les piliers et les parapets et le blocage des berges.
4. Choisir **passage souterrain**, puis marcher vers le nord entre les cristaux. Le mur s’efface à l’approche du sceau. Recharger dans la salle et ressortir par le même seuil. Pour la seconde salle, choisir **pierre gravée** et remonter vers le nord.
5. Vérifier la fluidité, la luminosité des cristaux et le nombre de textures après plusieurs retours au village. Sans le paramètre debug, la partie reprend au village.

## Technique

Le manifeste recense dix PNG du kit 6B.0, dont les modules adaptés des familles 18 et 21, le dallage 20 et les planches 22 à 24. Les cascades, la végétation et les colonnes réutilisent les ressources déjà intégrées. Les textures spécifiques sont chargées à l’entrée et libérées à la sortie. Les masques lumineux visibles partagent une horloge. Le sceau est dessiné une fois par chargement.

Les seuils restent franchissables à tout moment dans les deux sens. Leur apparence dépend de la distance à Milo et ne nécessite aucun état persistant. Les sites `ruins.*` utilisent le système de récolte existant et sa validation à l’importation. Les anciennes parties sans visite des ruines restent acceptées.
