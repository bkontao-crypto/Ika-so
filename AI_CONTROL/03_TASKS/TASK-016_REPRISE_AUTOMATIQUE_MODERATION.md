# TASK-016 — reprise automatique après rétablissement d'une annonce modérée

- Date de consolidation : 22/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Livraison : PR #342 fusionnée dans la branche d'intégration.
- CI : run #6193 signalé réussi dans le suivi des PR intégrées.
- Cette fiche isole le périmètre précis de reprise automatique après modération ; elle complète, sans remplacer, `TASK-016_ABONNEMENTS_SPONSORING.md`.

## Décision métier validée

Une campagne payée suspendue parce que son annonce est en modération doit reprendre automatiquement dès que l'annonce est rétablie et validée comme publiable, sans intervention supplémentaire du Superadmin.

## Règles à préserver

- Reprise uniquement si l'annonce est republiée, visible et non expirée.
- Le temps payé restant est préservé pendant la suspension et repris sans le perdre.
- L'événement de reprise est tracé par `RESUMED_LISTING_RESTORED`.
- Aucune reprise tant que l'annonce reste masquée, bloquée ou non publiable.
- Aucune reprise manuelle de suspension étrangère à ce motif.
- Aucune décision de modération n'est contournée.
- Aucun remboursement ou remplacement automatique n'est déclenché par cette reprise.

## État de livraison et preuves

- PR #342 : fusionnée dans `Nouvelle/Conception_de_sponsoring`.
- CI associée : run #6193 réussie selon le suivi d'intégration.
- La migration additive 137 a été préparée/intégrée dans le cadre de la tâche ; aucune exécution sur une base réelle n'est attestée par cette fiche.
- La recette authentifiée et la validation du comportement en préproduction/production ne sont pas déclarées réalisées ici.

## Limites

Cette fiche est documentaire. Elle ne modifie ni le code ni la base. Pour le détail technique, les tests et les décisions historiques, consulter la PR #342, `SUIVI_EXECUTION.md` et `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
