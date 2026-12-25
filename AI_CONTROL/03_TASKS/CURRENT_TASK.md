# Tâche courante — Owner Center : contrôles communs par groupe (25/12/2026)

- Demande du propriétaire (« un groupe d'écrans à la fois jusqu'à la fin, puis je fusionnerai »). Branche `ui/owner-center-controles-2026-12-25`, depuis `main` `fb661e76` (la PR #359 est déjà fusionnée). PR vers `main`, non fusionnée.
- Sur les 8 groupes : barre d'onglets du groupe, « Vue du groupe », favoris, actualisation. Tableaux : filtre, tri, pagination, colonnes masquables ; export CSV pour le Superadmin seulement. Préférences (densité, analyse affichée, période, lignes par page), conservées dans le navigateur.
- Corrigés à la relecture : courbes hors des cartes, fil d'Ariane sur deux lignes, maison du bandeau déplacée, indicateurs des expirations empilés, grille des comptes.
- Aucune migration, aucune route ni droit modifiés.
- Tests locaux : 1325/1326 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, 61 pages : aucune erreur, aucun débordement de page. Données de démonstration seulement.
- Limites : sur téléphone les tableaux sont en cartes, sans tri par en-tête ; l'export CSV n'est pas journalisé ; performance sur gros volume non mesurée ; recette du propriétaire et déploiement non faits.

---

## Tâche précédente (24/12/2026)

- Dépôt : `bkontao-crypto/Ika-so`.
- Autorisation : demande explicite du propriétaire du 24/12/2026 : « terminer la réconciliation documentaire, puis préparer une recette fonctionnelle du nouvel écran Clients & prospects ».
- Niveau : A (documentation uniquement). Aucune autorisation de fusion, déploiement, opération Neon/Render ou modification applicative.
- Branche de travail : `docs/owner-center-reconciliation-recette-2026-12-24`, créée depuis `main`.
- PR #359 : fusionnée le 24/12/2026, commit de fusion `b6d6b6994e7ced3139c7e11562b32603ed3101bc`.
- CI post-fusion #6396 : succès ; `test`, `docker`, `service-worker` réussis ; tests : 1 324/1 324, 0 échec, 0 ignoré.
- PR #359 : aucune migration ni changement de schéma. Dernière migration identifiée dans les suivis : 139 ; état d'application sur Neon non vérifié.
- Recette fonctionnelle préparée : `AI_CONTROL/03_TASKS/RECETTE_OWNER_CENTER_CLIENTS_PROSPECTS.md`.
- PR documentaire #362 ouverte vers `main`, non fusionnée ; SHA de tête `4b6c5468be31a5cf59b0c6f010cd4d87458f947b`. Aucun statut CI n'est encore publié sur ce SHA au dernier contrôle.
- À faire : surveiller la CI de la PR #362 ; recette authentifiée après confirmation du déploiement, avec comptes de test séparés.
- Interdictions pour cette tâche : ne pas modifier le code applicatif, ne pas créer de migration, ne pas fusionner, ne pas déployer, ne pas accéder à Neon/Render ni aux données réelles.
- Fin de tâche documentaire non déclarée tant que la PR documentaire et sa CI ne sont pas vérifiées.
