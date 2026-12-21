# 5F · Carnet de missions

**Phase terminée et validée par l’utilisateur sur iPhone.**

Le parchemin indique les nouveautés. Choisir une mission pour écouter la consigne à 0,60, la réécouter et voir sa progression et sa récompense. Le suivi affiche un seul objectif à la fois. **M’y conduire** prépare la destination dans la carte. **Y aller** lance la marche.

Les fiches dans `src/content/journey.ts` définissent les guides, illustrations, prérequis, destinations et récompenses. Les trois outils viennent de Za (hache), Jo (pioche) et Flo (arrosoir). Za accompagne le premier arbre et Flo le premier légume. Pierre aide à fabriquer une chaise et Sophie à décorer la maison. Les prérequis ordonnent le carnet sans bloquer le jeu libre.

Les outils, récoltes et la chaise constituent déjà la récompense de leur objectif. Un bouquet accompagne la première décoration. Quand un défi est requis, la réussite reste obligatoire avant le gain. Le tirage initial reste à parts égales entre français et mathématiques.

La réconciliation dans `src/domain/journey.ts` utilise les traces disponibles, notamment les outils acquis, les révisions des ressources, les exemplaires de chaise et les modifications du mobilier initial. Une ancienne action sans preuve suffisante peut rester à faire. La reprise d’une partie ne recrédite aucun gain historique.

Sur iPhone, ouvrir une partie existante, vérifier les objectifs reconnus, écouter une consigne, suivre une mission disponible et rejoindre sa cible. Après réussite, rouvrir le carnet et recharger la partie.
