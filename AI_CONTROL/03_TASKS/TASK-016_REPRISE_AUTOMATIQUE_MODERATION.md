# TASK-016 — reprise automatique après rétablissement d'une annonce modérée

- Date de consolidation : 22/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `65ac6db71446ad89a5bf318c2e6bfa5e1d08fd17`.
- Livraison : PR #342 fusionnée ; CI run #6193 réussie.
- Suivi documentaire consolidé par PR #351, fusionnée ; CI #6328 réussie (cette CI valide la documentation, pas la recette fonctionnelle TASK-016).
- Cette fiche isole le périmètre précis de reprise automatique après modération ; elle complète, sans remplacer, `TASK-016_ABONNEMENTS_SPONSORING.md`.

## Décision métier validée

Une campagne payée suspendue parce que son annonce est en modération doit reprendre automatiquement dès que l'annonce est rétablie et validée comme publiable, sans intervention supplémentaire du Superadmin.

## Règles à préserver

- Reprise uniquement si l'annonce est republiée, visible et non expirée.
- Le temps payé restant est préservé pendant la suspension.
- L'événement de reprise est tracé par `RESUMED_LISTING_RESTORED`.
- Aucune reprise tant que l'annonce reste masquée, bloquée ou non publiable.
- Aucune reprise manuelle de suspension étrangère à ce motif.
- Aucune décision de modération n'est contournée.
- Aucun remboursement ou remplacement automatique n'est déclenché par cette reprise.

## État de livraison et preuves

- PR #342 fusionnée ; CI #6193 réussie selon le suivi d'intégration.
- Migration additive 137 préparée/intégrée dans le cadre de la tâche ; aucune exécution sur une base réelle n'est attestée par cette fiche.
- Recette authentifiée et validation du comportement en préproduction/production non déclarées réalisées.

## Limites

Cette fiche est documentaire. Elle ne modifie ni le code ni la base. Pour le détail technique, consulter la PR #342, `SUIVI_EXECUTION.md` et `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
