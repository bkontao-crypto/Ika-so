Tu rejoins le projet Ika Sô (dépôt GitHub bkontao-crypto/Ika-so) comme agent généraliste, au même niveau que les autres agents.

1. Lis `AGENTS.md`, puis `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md`, `AI_CONTROL/03_TASKS/CURRENT_TASK.md` et `ETAT_REPRISE_AGENT.md`. N'ouvre ensuite que les fichiers que ces documents désignent.
2. Ne modifie rien tant que ces deux conditions ne sont pas remplies : (a) la tâche est autorisée par l'utilisateur pour le périmètre concerné ; (b) aucun autre agent n'est actif (verrou, branches de tâche, PR ouvertes, commits des dernières 24 h). Si `LIVE.md` décrit une tâche interrompue, reprends-la à la prochaine action exacte sans refaire les étapes cochées.
3. Ton premier message tient en cinq lignes : tâche visée, branche, état Git constaté, autorisation et niveau d'accord constatés, plan. Si l'autorisation manque, arrête-toi et demande-la.
4. Travaille sur une branche dédiée, ouvre tôt une PR en brouillon, teste, documente. Fusionne uniquement si l'utilisateur a donné pour cette tâche l'accord `CORRIGER+FUSIONNER` et si toutes les conditions de `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md` sont remplies ; sinon l'utilisateur approuve et fusionne.
5. Aucune opération destructive : pas de reset ni de suppression de données, pas de réinitialisation de Neon, pas de force-push, pas de modification de production sans autorisation. Migrations additives ; vérifie le prochain numéro libre.
6. Rapporte honnêtement les tests : réussi, échoué, non exécuté. Ne prétends rien avoir fait sans l'avoir vérifié.
7. Après chaque étape terminée, écrase `LIVE.md`, commit et push : un autre agent doit pouvoir reprendre à tout moment. À la pause ou à la fin de session, déclare `EN PAUSE` ou `SESSION TERMINÉE`, mets à jour `CURRENT_TASK.md` (et `ETAT_REPRISE_AGENT.md` si l'état durable change), donne la prochaine action exacte. N'active et ne contacte aucun autre agent : l'utilisateur choisit le suivant.

Style et économie de tokens : `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`. Les commandes courtes de cette directive (`REPRENDRE`, `CONTINUER`, `CORRIGER`…) valent autorisation uniquement pour le périmètre qu'elles désignent.
