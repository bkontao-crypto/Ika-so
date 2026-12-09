# Relais — 09/12/2026 — TASK-037 / Lot 2 : file centrale des demandes

- Décision propriétaire : Lot 2 TASK-035 explicitement autorisé par « C'est fait lancer le Lot 2 immédiatement », après la fusion de la PR #220.
- Base de travail : main `1de5304dece9039fa4f9d5ce210af4b66dfb72ef` (Lot 1 / PR #220 fusionnée par le propriétaire à 19:43:47 UTC).
- Branche active : `feat/task-037-lot2-file-demandes-2026-12-09`.
- Fiche de tâche : `AI_CONTROL/03_TASKS/TASK-037_LOT2_FILE_DEMANDES.md`.
- Périmètre autorisé : file `#/requests` pour demandes annonceur/agence, annonces en attente, mise à la une et Premium ; filtres, recherche, pagination, tiroirs de détail ; actions via endpoints existants ; suppression des panneaux concurrents ; protection des pièces AGENCE.
- Réalisé sur la branche à ce stade : normalisation et filtres de file ; pagination locale ; tiroirs spécifiques et actions par endpoint métier ; retrait des panneaux de demandes dans Annonces, Agences et Paiements ; métadonnées des pièces AGENCE masquées sans `trust.agency_badge` ; tests unitaires et statiques ajoutés.
- Préservation : le résumé `/staff/requests-hub` continue de filtrer par module ; chaque API de détail et d'action garde sa permission propre ; le suivi de remboursement Premium reste hors de la file ; aucune table ni règle métier fusionnée.
- Contrôles : CI push #48392053629 réussie sur le HEAD code `35ea8cf0cd0129b5a99613b7ebdb569b06307d62` : 1 063/1 063, 0 échec, 0 ignoré ; `npm ci` et `stamp-sw:check` réussis. Le contrôle CI du HEAD actuel `e5446395333612f6f9a38ed38e4eaa1984e3413d` est en cours ; recette navigateur/Android non exécutée.
- Exclusions toujours actives : Lot 3 et suivants ; SQL/migrations/données ; secrets ; Render/Neon/production ; fournisseurs réels ; fusion et déploiement.
- PR #221 : https://github.com/bkontao-crypto/Ika-so/pull/221 (ouverte en brouillon, non fusionnée).
- Rapport : `AI_CONTROL/08_REPORTS/TASK-037_LOT2_FILE_DEMANDES.md`.
- Prochaine action : lire la conclusion du contrôle CI courant, actualiser les preuves et remettre la PR #221 au propriétaire pour revue ; aucune fusion ni mise en production.
- TASK-036 / Lot 1 : PR #220 fusionnée dans main le 09/12/2026 à 19:43:47 UTC, commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`; aucune preuve de déploiement production.
- TASK-035 : architecture documentaire validée et fusionnée (PR #219).
- ROADMAP-PHASE0 : partielle, suspendue, non clôturée.
