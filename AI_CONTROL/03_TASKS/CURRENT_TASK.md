# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `41190675a16cbba75ff092ad3ccd6c4b1a96f52c` (PR #307 intégrée par le propriétaire).
- Branche documentaire : `docs/task-025-reconcile-pr307-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Statut : EN COURS. PR #307 fusionnée par le propriétaire le 15/12/2026 à 06:57:23 UTC ; CI #49483248621 réussie sur les jobs `test` (PostgreSQL), `docker` et `service-worker`.
- PR #306 complète le parcours HTTP autorisé d’un SUPERADMIN titulaire avec session MFA vérifiée pour `GET /api/mfa/required`, `GET /api/mfa/superadmins` et les transitions `PUT /api/mfa/required`. Les en-têtes `Cache-Control: no-store` sont également vérifiés. Aucun code applicatif, route, permission, migration ou donnée de production n’a été modifié.
- PR #304 a regroupé mutation et audit dans une transaction pour `saveSettings`, `saveRate`, `decidePartner`, `decideCommission` et `decideDispute` du programme d’apporteurs. Ses tests spécifiques simulent la propagation d’erreur/rollback ; ils ne prouvent pas un rollback PostgreSQL réel.
- PR #307 a actualisé le suivi après #306. CI #49483248621 : tests PostgreSQL, Docker et Service Worker réussis. Aucun PR n’est actuellement ouvert vers la branche d’intégration au dernier contrôle.

## Prochaine action

Reprendre la matrice route → délégation → permission métier → service → SQL → audit sur les opérations staff sensibles restantes, sans dupliquer les scénarios déjà fusionnés. Prioriser les opérations qui modifient des rôles, traitent des pièces privées, sanctions, paiements et exports. Pour chaque lot, vérifier les contrôles HTTP par rôle et les effets persistants pertinents.

La preuve de restauration PostgreSQL reste distincte : ne pas l’exécuter tant qu’une base jetable n’est pas identifiée et qu’une autorisation explicite n’a pas été obtenue.

## Garde-fous

Aucune modification de `main`, aucune fusion par l’agent, aucun déploiement, aucune migration ou opération sur données de production, aucun accès/changement Neon ou Render, aucun paiement/SMS réel, aucune restauration réelle sans base jetable et autorisation explicite. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
