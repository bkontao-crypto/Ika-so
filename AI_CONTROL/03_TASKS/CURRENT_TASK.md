# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 15/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `3fc3f90d865ee008bfc19311631321296017147b` (PR #308 intégrée par le propriétaire).
- Branche de travail : `audit/task-025-owner-activity-export-http-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 autorisée pour corrections réversibles, tests et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Statut : EN COURS. PR #308 fusionnée par le propriétaire le 15/12/2026 à 07:01:34 UTC ; CI #49483922382 réussie. PR #309 ouverte le 15/12/2026 à 07:03:40 UTC, en attente de CI.
- PR #306 complète le parcours HTTP autorisé d’un SUPERADMIN titulaire avec session MFA vérifiée pour `GET /api/mfa/required`, `GET /api/mfa/superadmins` et les transitions `PUT /api/mfa/required`. Les en-têtes `Cache-Control: no-store` sont également vérifiés. Aucun code applicatif, route, permission, migration ou donnée de production n’a été modifié.
- PR #304 a regroupé mutation et audit dans une transaction pour `saveSettings`, `saveRate`, `decidePartner`, `decideCommission` et `decideDispute` du programme d’apporteurs. Ses tests spécifiques simulent la propagation d’erreur/rollback ; ils ne prouvent pas un rollback PostgreSQL réel.
- PR #307 a actualisé le suivi après #306 ; PR #308 a actualisé le suivi après #307. PR #309 ajoute `test/owner-activity-export-access-http.test.js` : matrice HTTP USER/MODERATOR/ADMIN/SUPERADMIN pour les exports CSV/PDF d'activité, contrôle de délégation `activity`, permission métier `audit.read`, limitation de fréquence et en-têtes `no-store`. Test uniquement ; aucun code applicatif ou permission modifiés. CI de #309 non encore vérifiée.

## Prochaine action

Contrôler la CI de #309 sur son HEAD exact ; en cas d'échec, corriger cette même branche. Après fusion par le propriétaire, reprendre la matrice route → délégation → permission métier → service → SQL → audit sur les opérations staff sensibles restantes, sans dupliquer les scénarios déjà fusionnés.

La preuve de restauration PostgreSQL reste distincte : ne pas l’exécuter tant qu’une base jetable n’est pas identifiée et qu’une autorisation explicite n’a pas été obtenue.

## Garde-fous

Aucune modification de `main`, aucune fusion par l’agent, aucun déploiement, aucune migration ou opération sur données de production, aucun accès/changement Neon ou Render, aucun paiement/SMS réel, aucune restauration réelle sans base jetable et autorisation explicite. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.


- PR #266 reste une PR distincte ciblant `main` ; elle n'a pas été modifiée ni fusionnée. `main` reste hors périmètre.
