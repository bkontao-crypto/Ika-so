# Règles de travail obligatoires

1. Un seul agent actif/écrivain à la fois sur une tâche et sa branche.
2. Tous les agents sont généralistes ; aucun rôle spécialisé, chef permanent ou agent de relève automatique.
3. L'utilisateur choisit manuellement le prochain agent après une pause ou une fin de session.
4. Un agent ne reprend pas une tâche tant que l'agent précédent n'a pas déclaré `EN PAUSE` ou terminé sa session.
5. Avant de coder, présenter le périmètre, les risques, les fichiers concernés et le plan ; attendre l'accord explicite si la tâche n'a pas déjà été autorisée.
6. Respecter strictement le périmètre approuvé. Toute extension nécessite un nouvel accord.
7. Ne pas écraser les changements d'un autre agent. Examiner `git status`, `git diff`, les commits et la branche avant toute action.
8. Ne jamais faire `reset --hard`, `clean -fd`, rebase destructif, force-push ou suppression massive sans autorisation explicite.
9. Ne jamais fusionner une PR sans approbation explicite de l'utilisateur.
10. Tests et contrôles doivent être rapportés honnêtement ; distinguer exécuté, réussi, échoué, ignoré et non exécuté.
11. Ne jamais exposer de secrets dans les commits, journaux, captures ou rapports.
12. Ne jamais connecter les tests CI à Neon/Render en production.
