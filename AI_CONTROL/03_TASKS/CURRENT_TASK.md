# Tâche en cours — TASK-037 / Lot 2 : file centrale des demandes

- Date : 09/12/2026.
- Statut : **EN COURS — développement sur branche dédiée ; CI à contrôler sur le dernier HEAD**.
- Autorisation : le propriétaire a validé TASK-035 et le Lot 1 ; la PR #220 a été fusionnée par le propriétaire le 09/12/2026 à 19:43:47 UTC. Le propriétaire a ensuite explicitement autorisé le Lot 2 immédiatement.
- Base : `main`, commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`.
- Branche : `feat/task-037-lot2-file-demandes-2026-12-09`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-037_LOT2_FILE_DEMANDES.md`.
- Périmètre : une file centrale pour demandes annonceur/agence, annonces en attente, mises à la une et demandes Premium ; filtres, recherche, pagination, tiroirs de détail ; actions via les endpoints métier existants ; retrait des panneaux concurrents ; protection de la visibilité des pièces AGENCE.
- Modifications réalisées à ce stade : normalisation et filtres de file ; interface unifiée avec panneaux de détail et actions métier ; suppression des panneaux de demandes en double dans Annonces, Agences et Paiements ; masquage des pièces AGENCE si `trust.agency_badge` manque ; tests unitaires et statiques ajoutés.
- Exclusions : Lot 3 et suivants ; signalements/réclamations ; SQL/migrations/données ; secrets ; Render/Neon/production ; modification des règles métier ; fusion et déploiement.
- Tests : CI lancée sur plusieurs commits intermédiaires ; attendre la conclusion du run associé au HEAD final et relire les journaux avant toute déclaration de réussite.
- PR : à ouvrir en brouillon après stabilisation du code, des tests et du diff.
- Prochaine action : terminer les contrôles, mettre à jour le rapport de livraison, ouvrir la PR sans fusion.
- Tâches précédentes : TASK-035 documentation fusionnée dans main (PR #219, commit `3faab63a6498f4059dbb956ade9a6a1b8cce95c9`) ; TASK-036 Lot 1 fusionné dans main (PR #220, commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`).
- ROADMAP-PHASE0 : toujours partielle et suspendue ; non clôturée par les lots TASK-035 à TASK-037.
