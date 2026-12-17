# Instructions permanentes pour Codex

Lire GAME_DESIGN.md, ART_DIRECTION.md, TECHNICAL_DESIGN.md et ROADMAP.md avant toute modification. Les décisions utilisateur explicites priment sur les propositions techniques et les images. En cas de contradiction importante, demander validation. Les références dans docs/references ne sont pas des assets de production. Ne jamais inclure les photos originales de Milo, secrets ou données de sauvegarde dans Git.

- Travailler uniquement sur la phase explicitement demandée. Ne pas anticiper les suivantes ni réécrire le projet sans justification.
- Avant modification : inspecter le dépôt, l'état Git, les scripts existants et proposer un plan limité. Préserver les changements utilisateur.
- TypeScript strict, logique métier testable hors Phaser, identifiants stables, contenu séparé de l'état, dépendances minimales et verrouillées. Pas de `any` injustifié ni de tests désactivés pour faire passer CI.
- iPhone paysage prioritaire, contrôles tactiles robustes, clavier desktop, lisibilité enfant, français, audio réécoutable. Aucun combat, santé, faim obligatoire, pression temporelle éducative, publicité ou microtransaction.
- Sauvegarde locale versionnée derrière une interface. Ne pas développer export/import ou cloud, mais ne pas bloquer leur ajout. Pas de backend ni d'API IA.
- Lecture : réutiliser le contenu validé de MiloApprend-Content via adaptateur et fallback; ne pas modifier le projet existant. Maths indépendant. Ne pas inventer le contrat JSON réel.
- Ajouter des tests unitaires et navigateur pertinents selon les règles de validation ci-dessous.
- Assets : originaux ou licences compatibles documentées; pas de copie de jeux commerciaux, pas de logo de marque. Signaler placeholders. Pas de photo source dans le repo.
- Ne pas créer de compte, publier, pousser, fusionner, modifier une branche protégée ou effectuer une action destructive sans autorisation. Ne pas écraser le travail existant.
- Fin de phase : résumer changements, fichiers, commandes et résultats réels, limites, décisions prises, étapes de validation manuelle et prochain jalon. Attendre l'accord avant de poursuivre.
- Mettre à jour la documentation uniquement si décision approuvée ou clarification technique non contradictoire; identifier les hypothèses.

## Validations et préservation du quota Codex

- Privilégier les tests unitaires et navigateur ciblés sur les fonctionnalités modifiées. Exécuter les contrôles locaux pertinents parmi le typage, le lint, le build et la validation du contenu. Signaler les vérifications omises et pourquoi.
- Réserver les suites complètes aux jalons importants. Ne pas lancer systématiquement la suite navigateur complète après chaque modification.
- Pour chaque échec intermittent, limiter le travail à une seule investigation ciblée et une seule réexécution du scénario concerné.
- Si le problème persiste, documenter l’échec et son impact potentiel, puis s’arrêter jusqu’à l’accord explicite de l’utilisateur.
- Ne jamais affaiblir, désactiver ou supprimer un test pour obtenir un résultat positif. Éviter toute refactorisation disproportionnée pour un problème propre à l’environnement de test.
- Accorder une importance particulière à la validation sur l’iPhone réel de l’utilisateur. Distinguer les résultats rapportés sur l’appareil des simulations navigateur. Ne jamais présenter une émulation comme un essai sur iPhone réel.
- Ne jamais surveiller GitHub Actions, interroger périodiquement son état ni attendre la fin des workflows. Ne lancer aucune boucle de correction automatique de la CI.
- Après les validations locales et les opérations Git explicitement autorisées, terminer l’intervention. L’utilisateur vérifiera les résultats dans GitHub et transmettra les diagnostics si nécessaire.
