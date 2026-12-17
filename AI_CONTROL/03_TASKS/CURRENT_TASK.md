# Tâche courante — CORR-OWNER-CAMPAIGN-FILTER-001 : filtres des dossiers publicitaires Owner Center

- Date : 17/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de base vérifié `9710bb62558a16f30ae2cf3d70bd620ec1c3f362`.
- Branche de travail : `fix/owner-center-campaign-moderation-status-filters-2026-12-17` ; trois commits de correction/test déjà présents, aucun écart avec la base au démarrage.
- PR #266 vers `main` reste ouverte et intacte ; aucun travail sur `main`.
- Autorisation : accord explicite du propriétaire le 17/12/2026 ; niveau A ; fusion réservée au propriétaire. Détail dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Objectif : rendre le filtre « Tous les dossiers » exhaustif et faire filtrer la liste sur le statut réel des dossiers de modération publicitaire, sans confondre statut du dossier et statut de diffusion de la campagne.
- Modifications déjà poussées : `server/services/campaign-moderation.js` (suppression de la restriction aux seuls statuts actifs, validation des statuts réels, priorité d'affichage des dossiers actifs) ; `public/js/owner/v-modules.js` (options de tous les statuts et message vide corrigé) ; `test/campaign-moderation-pg.test.js` (assertions PostgreSQL liste exhaustive et filtres précis).
- Migration : aucune.
- Exclusions : aucune modification de `main`, aucune fusion, aucun déploiement, aucune opération Neon/Render/production, aucun changement de données ou permission.
- Tests locaux : non exécutés par l'agent ; CI à contrôler sur le HEAD final.
- Prochaine action : contrôler le diff, ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`, puis vérifier les jobs CI et corriger tout échec dans cette même branche.
