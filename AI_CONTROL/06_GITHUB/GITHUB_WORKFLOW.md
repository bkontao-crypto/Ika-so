# Workflow GitHub

1. Une tâche autorisée = une branche dédiée.
2. Nom recommandé : `feature/task-XXX-description`, `fix/task-XXX-description` ou `docs/task-XXX-description`.
3. Un seul agent écrit sur la branche à la fois.
4. Avant reprise : lire `AI_CONTROL/04_HANDOVER/LIVE.md`, puis vérifier `git status`, branche, `git log`, `git diff` et état distant.
5. Ouvrir tôt une PR en brouillon : c'est le signal visible qu'une tâche est active.
6. Avant de prendre une tâche : lister les branches, les PR ouvertes et les commits des dernières 24 h. Une activité récente sans pause déclarée impose de demander à l'utilisateur.
7. Pousser la branche après chaque étape terminée, avec la mise à jour de `LIVE.md`, si autorisé et possible.
8. PR : utiliser le modèle unique `.github/PULL_REQUEST_TEMPLATE.md` (objectif, périmètre, risques, migrations, tests).
9. CI doit utiliser des dépendances et données de test, jamais la base de production.
10. Fusion : l'utilisateur clique sur « Merge » (niveaux A et C), ou l'agent fusionne lui-même uniquement si l'utilisateur a donné `CORRIGER+FUSIONNER` pour cette tâche et si toutes les conditions du niveau B de `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md` sont remplies. Sinon, l'agent attend.
11. Mode de fusion habituel : commit de fusion ; retour arrière par `git revert -m 1` suivi du commit de fusion (voir `Dossier_Suivi/00_INDEX.md`).
12. Après fusion : vérifier le résultat ; supprimer la branche distante de la tâche fusionnée (niveau B, ou sur demande de l'utilisateur), jamais la branche par défaut ni celle d'un autre agent.
13. Ne jamais force-push ni réécrire l'historique partagé sans autorisation explicite.
14. Conflit dans un fichier de suivi : ne pas le résoudre dans l'éditeur web GitHub ; mettre la branche à jour depuis la branche principale (voir règle 15 de `WORKING_RULES.md`).

## Protections recommandées (à régler par le propriétaire)
À configurer dans Settings → Rules du dépôt. Un agent ne peut ni les lire ni les poser : état actuel non vérifié le 2026-11-29. Des commits ont été poussés directement sur la branche principale par le propriétaire, ce qui suggère qu'aucune règle ne l'empêche aujourd'hui.
- Exiger une PR pour modifier la branche principale.
- Exiger le contrôle `test` avant fusion.
- Interdire le force-push et la suppression de la branche principale.
- Activer « Automatically delete head branches » : la branche fusionnée est supprimée par GitHub lui-même.
- Ne pas exiger l'approbation d'un second relecteur : le propriétaire est seul, et l'auteur d'une PR ne peut pas approuver la sienne. Son clic sur « Merge » est l'approbation.
- Si les agents poussent avec les identifiants du propriétaire, ces protections ne les distinguent pas de lui. Pour que « pas de fusion sans accord » soit aussi technique, donner aux agents un jeton limité (contenu et PR, sans droit de fusion) ; le niveau B demande alors un droit de fusion pour les agents concernés.

## CI actuel
`.github/workflows/ci.yml` lance `npm ci`, `stamp-sw:check` et `npm test` sur un PostgreSQL de service jetable (`DATABASE_URL_TEST`), à chaque push et chaque PR. Aucun secret, aucun accès à la production. Amélioration proposée, non appliquée : `permissions: contents: read` (TASK-003, autorisation distincte).
