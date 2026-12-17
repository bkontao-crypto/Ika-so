# Relais IKA SÔ — 17/12/2026 — CORR-OWNER-CAMPAIGN-FILTER-001

- PR #328 (TASK-052) vérifiée fusionnée dans `Nouvelle/Conception_de_sponsoring` ; PR #266 vers `main` reste ouverte et intacte.
- Autorisation explicite reçue : finaliser la correction des filtres de dossiers publicitaires, ajouter les tests PostgreSQL, mettre à jour les suivis et ouvrir une PR vers la branche d'intégration. Niveau A ; fusion réservée au propriétaire.
- Base vérifiée : HEAD d'intégration `9710bb62558a16f30ae2cf3d70bd620ec1c3f362`. Branche dédiée : `fix/owner-center-campaign-moderation-status-filters-2026-12-17`.
- Correction backend : `listForStaff` accepte les statuts réels du cycle de modération et n'impose plus la restriction à la seule file active ; sans filtre, renvoie tous les dossiers ; les dossiers actifs restent prioritaires dans l'ordre d'affichage.
- Interface : le filtre propose les statuts métier connus (soumission, revue, décisions, recours et décisions de recours) ; le message vide ne prétend plus que la liste ne contient que des dossiers actifs.
- Test PostgreSQL : assertions ajoutées pour vérifier l'inclusion de dossiers de statuts distincts et le filtrage exact par statut.
- Fichiers de code : `server/services/campaign-moderation.js`, `public/js/owner/v-modules.js`, `test/campaign-moderation-pg.test.js`. Suivis : `CURRENT_TASK.md` et `APPROVALS.md` actualisés.
- Migration : aucune. Aucune donnée, permission, règle métier, dépendance ou workflow modifié.
- Contrôles : tests locaux non exécutés par l'agent ; CI sera vérifiée sur le HEAD de la PR. Diff à contrôler par comparaison avec la base avant ouverture.
- Exclusions respectées : aucune modification de `main`, aucune fusion, aucun déploiement, aucune opération Neon/Render/production, aucun paiement réel.
- Prochaine action : vérifier le diff final, ouvrir la PR vers `Nouvelle/Conception_de_sponsoring`, puis suivre tous les jobs CI et corriger si nécessaire.
