# Workflow GitHub

1. Une tâche autorisée = une branche dédiée.
2. Nom recommandé : `feature/task-XXX-description` ou `fix/task-XXX-description`.
3. Un seul agent écrit sur la branche à la fois.
4. Avant reprise : vérifier `git status`, branche, `git log`, `git diff` et état distant.
5. Pousser la branche si autorisé et possible.
6. Ouvrir une PR avec objectif, périmètre, risques, migrations, tests et captures utiles.
7. CI doit utiliser des dépendances et données de test, jamais la base de production.
8. Attendre une approbation explicite de l'utilisateur avant merge.
9. Après merge approuvé : vérifier le résultat, fermer/supprimer la branche distante uniquement selon la politique du dépôt, sans supprimer la branche par défaut.
10. Ne jamais force-push ni réécrire l'historique partagé sans autorisation explicite.
