# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `42a3935c9bca35d6efe788e1f63f6ce67a9ebbc5` (PR #304 intégrée par le propriétaire).
- Branche documentaire : `docs/task-025-reconcile-pr304-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Statut : EN COURS. PR #304 fusionnée par le propriétaire le 15/12/2026 à 06:45:19 UTC ; commit de fusion `42a3935c9bca35d6efe788e1f63f6ce67a9ebbc5`. CI #49481408163 réussie sur les jobs `test` (PostgreSQL), `docker` et `service-worker`.
- PR #304 regroupe désormais mutation et audit dans une transaction pour `saveSettings`, `saveRate`, `decidePartner`, `decideCommission` et `decideDispute` du programme d’apporteurs. Les tests spécifiques simulent la propagation d’erreur/rollback ; ils ne prouvent pas un rollback PostgreSQL réel.
- Aucun PR ouvert vers la branche d’intégration au dernier contrôle. Un seul agent écrivain par tâche ; aucune autre branche de correction ne doit être ouverte en parallèle.

## Prochaine action

Reprendre la matrice route → délégation → permission métier → service → SQL → audit sur les routes staff sensibles restantes, sans dupliquer les scénarios déjà fusionnés. Prioriser les opérations qui modifient des rôles, traitent des pièces privées, sanctions, paiements et exports. Pour chaque lot, vérifier les contrôles HTTP par rôle et les effets persistants pertinents.

La preuve de restauration PostgreSQL reste distincte : ne pas l’exécuter tant qu’une base jetable n’est pas identifiée et qu’une autorisation explicite n’a pas été obtenue.

## Garde-fous

Aucune modification de `main`, aucune fusion par l’agent, aucun déploiement, aucune migration ou opération sur données de production, aucun accès/changement Neon ou Render, aucun paiement/SMS réel, aucune restauration réelle sans base jetable et autorisation explicite. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
