# Relais IKA SÔ — état vivant

## Mise à jour — 25/12/2026 — Owner Center : contrôles communs par groupe
- Demande du propriétaire (« un groupe d'écrans à la fois jusqu'à la fin, puis je fusionnerai »). Branche `ui/owner-center-controles-2026-12-25`, depuis `main` `fb661e76` (la PR #359 est déjà fusionnée). PR vers `main`, non fusionnée.
- Sur les 8 groupes : barre d'onglets du groupe, « Vue du groupe », favoris, actualisation. Tableaux : filtre, tri, pagination, colonnes masquables ; export CSV pour le Superadmin seulement. Préférences (densité, analyse affichée, période, lignes par page), conservées dans le navigateur.
- Corrigés à la relecture : courbes hors des cartes, fil d'Ariane sur deux lignes, maison du bandeau déplacée, indicateurs des expirations empilés, grille des comptes.
- Aucune migration, aucune route ni droit modifiés.
- Tests locaux : 1325/1326 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, 61 pages : aucune erreur, aucun débordement de page. Données de démonstration seulement.
- Limites : sur téléphone les tableaux sont en cartes, sans tri par en-tête ; l'export CSV n'est pas journalisé ; performance sur gros volume non mesurée ; recette du propriétaire et déploiement non faits.

## Mise à jour — 24/12/2026 — réconciliation PR #359 et recette Owner Center

- PR #359 « Owner Center : bandeaux d'analyse et Clients & prospects » : fusion confirmée le 24/12/2026 ; commit de fusion `b6d6b6994e7ced3139c7e11562b32603ed3101bc`.
- CI post-fusion sur ce commit : run #6396 terminé avec succès ; jobs `test`, `docker`, `service-worker` réussis ; job de tests : 1 324 réussis, 0 échec, 0 ignoré.
- Aucun changement de schéma ou fichier de migration dans la PR #359. Dernière migration repérée dans les suivis : 139 ; application sur Neon non vérifiée.
- Branche documentaire actuelle : `docs/owner-center-reconciliation-recette-2026-12-24`. PR #359 ne doit pas être rouverte ni modifiée.
- Recette préparée dans `AI_CONTROL/03_TASKS/RECETTE_OWNER_CENTER_CLIENTS_PROSPECTS.md` : accès par rôle, périodes, cohérence des métriques, score, confidentialité, lecture seule, responsive et preuves.
- Non fait : déploiement Render, recette authentifiée sur environnement déployé, vérification de données réelles et validation du propriétaire.
- PR documentaire #362 ouverte vers `main`, non fusionnée. Contrôles de statut interrogés : aucun check publié à cet instant. Attendre/contrôler la CI avant toute décision. Ne pas fusionner ni déployer sans autorisation.

## Garde-fous
Aucun changement applicatif, aucune migration, aucune opération Neon/Render, aucune donnée de production et aucun paiement réel dans cette étape.
