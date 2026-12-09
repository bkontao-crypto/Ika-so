# Tâche en cours — TASK-037 / Lot 2 : file centrale des demandes

- Date : 09/12/2026.
- Statut : **CODE LIVRÉ — CI push #48392053629 réussie (1 063/1 063) ; PR #221 en brouillon ; CI HEAD #48393099028 en cours**.
- Autorisation : le propriétaire a validé TASK-035 et le Lot 1 ; la PR #220 a été fusionnée par le propriétaire le 09/12/2026 à 19:43:47 UTC. Le propriétaire a ensuite explicitement autorisé le Lot 2 immédiatement.
- Base : `main`, commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`.
- Branche : `feat/task-037-lot2-file-demandes-2026-12-09`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-037_LOT2_FILE_DEMANDES.md`.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-037_LOT2_FILE_DEMANDES.md`. 
- Périmètre : une file centrale pour demandes annonceur/agence, annonces en attente, mises à la une et demandes Premium ; filtres, recherche, pagination, tiroirs de détail ; actions via les endpoints métier existants ; retrait des panneaux concurrents ; protection de la visibilité des pièces AGENCE.
- Modifications réalisées à ce stade : normalisation et filtres de file ; interface unifiée avec panneaux de détail et actions métier ; suppression des panneaux de demandes en double dans Annonces, Agences et Paiements ; masquage des pièces AGENCE si `trust.agency_badge` manque ; tests unitaires et statiques ajoutés.
- Exclusions : Lot 3 et suivants ; signalements/réclamations ; SQL/migrations/données ; secrets ; Render/Neon/production ; modification des règles métier ; fusion et déploiement.
- Tests : CI push #48392053629 réussie sur le HEAD code `35ea8cf0cd0129b5a99613b7ebdb569b06307d62` : `npm ci`, `stamp-sw:check`, `npm test` ; 1 063 réussis, 0 échec, 0 ignoré. Le contrôle du HEAD actuel `e5446395333612f6f9a38ed38e4eaa1984e3413d` (avertissement des plafonds) est en cours. Recette navigateur/Android non exécutée.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/221 (ouverte en brouillon, non fusionnée).
- Prochaine action : lire la conclusion du contrôle CI courant, mettre à jour le rapport, puis remettre la PR #221 au propriétaire pour revue ; aucune fusion ni déploiement.
- Tâches précédentes : TASK-035 documentation fusionnée dans main (PR #219, commit `3faab63a6498f4059dbb956ade9a6a1b8cce95c9`) ; TASK-036 Lot 1 fusionné dans main (PR #220, commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`).
- ROADMAP-PHASE0 : toujours partielle et suspendue ; non clôturée par les lots TASK-035 à TASK-037.
