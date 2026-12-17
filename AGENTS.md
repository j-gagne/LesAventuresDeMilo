# Instructions permanentes pour Codex

Lire GAME_DESIGN.md, ART_DIRECTION.md, TECHNICAL_DESIGN.md et ROADMAP.md avant toute modification. Les décisions utilisateur explicites priment sur les propositions techniques et les images. En cas de contradiction importante, demander validation. Les références dans docs/references ne sont pas des assets de production. Ne jamais inclure les photos originales de Milo, secrets ou données de sauvegarde dans Git.

- Travailler uniquement sur la phase explicitement demandée. Ne pas anticiper les suivantes ni réécrire le projet sans justification.
- Avant modification : inspecter le dépôt, l'état Git, les scripts existants et proposer un plan limité. Préserver les changements utilisateur.
- TypeScript strict, logique métier testable hors Phaser, identifiants stables, contenu séparé de l'état, dépendances minimales et verrouillées. Pas de `any` injustifié ni de tests désactivés pour faire passer CI.
- iPhone paysage prioritaire, contrôles tactiles robustes, clavier desktop, lisibilité enfant, français, audio réécoutable. Aucun combat, santé, faim obligatoire, pression temporelle éducative, publicité ou microtransaction.
- Sauvegarde locale versionnée derrière une interface. Ne pas développer export/import ou cloud, mais ne pas bloquer leur ajout. Pas de backend ni d'API IA.
- Lecture : réutiliser le contenu validé de MiloApprend-Content via adaptateur et fallback; ne pas modifier le projet existant. Maths indépendant. Ne pas inventer le contrat JSON réel.
- Tests : ajouter tests unitaires et navigateur pertinents; exécuter typecheck, lint, tests, build et validation contenu quand disponibles. Ne jamais prétendre avoir testé un iPhone réel si seulement émulation. Signaler tout test non exécuté et pourquoi.
- Assets : originaux ou licences compatibles documentées; pas de copie de jeux commerciaux, pas de logo de marque. Signaler placeholders. Pas de photo source dans le repo.
- Ne pas créer de compte, publier, pousser, fusionner, modifier une branche protégée ou effectuer une action destructive sans autorisation. Ne pas écraser le travail existant.
- Fin de phase : résumer changements, fichiers, commandes et résultats réels, limites, décisions prises, étapes de validation manuelle et prochain jalon. Attendre l'accord avant de poursuivre.
- Mettre à jour la documentation uniquement si décision approuvée ou clarification technique non contradictoire; identifier les hypothèses.
- Ne surveille jamais activement les GitHub Actions après un push, sauf demande explicite de l'utilisateur.
- Ne fais aucun polling et n'attends pas la fin des workflows.
- N'entreprends aucune boucle de correction automatique de la CI.
- Ne désactive aucun test pour contourner un échec.
- Après les validations locales et le push, termine ton intervention.
- L'utilisateur vérifiera lui-même les résultats dans GitHub et transmettra les diagnostics si nécessaire.
