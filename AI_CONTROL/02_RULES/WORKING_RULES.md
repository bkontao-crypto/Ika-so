# Règles de travail obligatoires

1. Un seul agent actif/écrivain à la fois sur une tâche et sa branche.
2. Tous les agents sont généralistes ; aucun rôle spécialisé, chef permanent ou agent de relève automatique.
3. L'utilisateur choisit manuellement le prochain agent après une pause ou une fin de session.
4. Un agent ne reprend pas une tâche tant que l'agent précédent n'a pas déclaré `EN PAUSE` ou terminé sa session.
5. Avant de coder, présenter le périmètre, les risques, les fichiers concernés et le plan ; attendre l'accord explicite si la tâche n'a pas déjà été autorisée. Une demande explicite de l'utilisateur vaut autorisation pour le périmètre qu'elle désigne, à consigner dans `APPROVALS.md` avec son niveau (A par défaut).
6. Respecter strictement le périmètre approuvé. Toute extension nécessite un nouvel accord.
7. Ne pas écraser les changements d'un autre agent. Examiner `git status`, `git diff`, les commits et la branche avant toute action.
8. Ne jamais faire `reset --hard`, `clean -fd`, rebase destructif, force-push ou suppression massive sans autorisation explicite.
9. Ne jamais fusionner une PR sans approbation explicite de l'utilisateur : son clic (niveaux A et C), ou son accord `CORRIGER+FUSIONNER` donné pour cette tâche (niveau B), dans les conditions de `AUTONOMY_LEVELS.md`.
10. Tests et contrôles doivent être rapportés honnêtement ; distinguer exécuté, réussi, échoué, ignoré et non exécuté.
11. Ne jamais exposer de secrets dans les commits, journaux, captures ou rapports.
12. Ne jamais connecter les tests CI à Neon/Render en production.
13. Avant de nommer une migration, appliquer la règle de numérotation de `DATA_SAFETY.md`.
14. Dans les fichiers `.md` du dépôt, ne jamais écrire un nom de branche (`main`, `feature/…`, `fix/…`) seul sur une ligne, ni un marqueur de conflit : `test/depot-integrite.test.js` échouerait. Citer les branches dans une phrase.
15. Conflit dans un fichier de suivi (fiche de reprise notamment) : ne pas le résoudre dans l'éditeur web GitHub ; mettre la branche à jour depuis la branche principale, puis réécrire le fichier en conservant le contenu des deux côtés.
16. Questions à l'utilisateur : formulaire à choix avec réponses suggérées lorsque l'outil existe (pratique du propriétaire).
17. Les règles de style et d'économie de tokens de `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md` s'appliquent, sans jamais primer sur les règles 1 à 12.
18. Après chaque étape terminée, écraser `AI_CONTROL/04_HANDOVER/LIVE.md`, commit et push, pour qu'un autre agent puisse reprendre à tout moment sans recommencer.
