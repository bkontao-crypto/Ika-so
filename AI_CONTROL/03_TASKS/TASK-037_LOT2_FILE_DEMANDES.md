# TASK-037 — Lot 2 : file centrale des demandes

- Date d'ouverture : 09/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Base : `main`, commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef` (fusion du Lot 1 / PR #220).
- Branche : `feat/task-037-lot2-file-demandes-2026-12-09`.
- Référence fonctionnelle : TASK-035, §4.3, §4.4, §9 (Lot 2), §10 (tests d'acceptation).
- Autorisation : le propriétaire a explicitement demandé « C'est fait lancer le Lot 2 immédiatement » le 09/12/2026, après fusion du Lot 1. Autorisation limitée au Lot 2.
- Statut actuel au 10/12/2026 : CODE FUSIONNÉ — PR #221 fusionnée le 09/12/2026 à 23:12:12 UTC ; commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`. CI post-fusion réussie (runs #4667, #4628, #4627). Recette navigateur/Android non exécutée et reportée à la demande du propriétaire.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-037_LOT2_FILE_DEMANDES.md`.

## 1. Objectif

Faire de `#/requests` une véritable file de travail commune pour les quatre catégories déjà identifiées, sans fusionner leurs règles métier :
1. Demandes annonceur/agence.
2. Annonces en attente de modération.
3. Demandes de mise à la une.
4. Demandes Premium.

## 2. Périmètre autorisé

- Une liste homogène qui conserve le type, l'identifiant et la donnée source de chaque dossier.
- Filtres par module/type, statut ouvert, ancienneté, priorité/retard et recherche textuelle.
- Pagination de l'interface.
- Panneau de détail (tiroir) adapté à chaque catégorie.
- Actions métier dans le tiroir, appelant exclusivement les endpoints existants et dédiés.
- Affichage des compteurs réels fournis par le service existant.
- Chargement des catégories seulement si le résumé serveur confirme l'accès au module.
- Retrait des affichages concurrents des demandes en attente dans Annonces, Agences & annonceurs et Paiements & finances.
- Protection de la visibilité des pièces AGENCE : les métadonnées des pièces ne sont montrées que si `trust.agency_badge` est accordée ; l'endpoint de lecture des fichiers conserve sa vérification serveur.
- Tests unitaires des filtres, du tri, de la pagination, de l'isolation par module, des permissions documentaires et de l'absence de panneaux concurrents.

## 3. Contrats métier à préserver

- Annonceur : `GET /staff/advertiser-applications?status=OPEN`, lecture des pièces par `GET /staff/advertiser-applications/:id/documents/:documentId`, décision par `POST /staff/advertiser-applications/:id/decide`.
- Annonce : `GET /staff/queue`, décision par `POST /staff/listings/:id/decision`.
- Mise à la une : `GET /staff/featured-requests`, décision par `POST /staff/featured-requests/:id/decision`.
- Premium : `GET /staff/premium-requests`, étapes et décision par les routes `/staff/premium-requests/:id/steps/:step` et `/staff/premium-requests/:id/decision`.
- Le suivi des remboursements Premium reste séparé.
- Le service `GET /staff/requests-hub` demeure un résumé/filtre d'accès, pas un endpoint générique d'écriture.
- Chaque service conserve ses contrôles de permission, sa validation métier, sa gestion de concurrence et son audit.

## 4. Fichiers concernés (prévision, à ajuster selon le diff réel)

- `public/js/owner/main.js` (libellé de navigation).
- `public/js/owner/main.js`.
- `public/js/owner/v-modules.js`
- `public/js/owner/request-queue.js`
- `public/css/owner.css`
- `server/services/advertiser-applications.js`
- `test/request-queue.test.js`
- `test/requests-unified-ui.test.js`
- `test/requests-hub.test.js`
- `test/advertiser-applications.test.js`

## 5. Critères de sortie

- [x] Les quatre catégories s'affichent dans une seule file selon les droits effectifs.
- [x] Aucun compte ne reçoit les données d'un module non autorisé.
- [ ] Les filtres et la pagination fonctionnent et restent accessibles sur mobile.
- [x] Chaque tiroir affiche uniquement les informations permises.
- [x] Chaque action utilise le endpoint propriétaire de la catégorie et traite les conflits/dossiers déjà traités par les erreurs serveur.
- [x] Les pièces d'agence ne sont pas listées pour les rôles sans `trust.agency_badge`, et leur endpoint reste protégé.
- [x] Les panneaux en double ont été retirés des écrans spécialisés sans supprimer leurs autres fonctions.
- [x] Tests ciblés et suite CI complets réussis sur le dernier HEAD.
- [x] Diff complet relu ; aucun SQL, migration, modification de données ou secret.
- [x] PR #221 fusionnée après validation du propriétaire ; aucun déploiement revendiqué.

## 6. Exclusions

- Lot 3 et suivants.
- Signalements et réclamations.
- Fusion des données/tables ou création d'un endpoint générique de décision.
- Modifications des règles d'approbation, de modération, de Premium, de prix ou de remboursement.
- SQL, migrations, changement de schéma ou données.
- Render, Neon, fournisseurs, secrets, environnement de production, fusion et déploiement.

## 7. Protocole

Travail réalisé sur cette branche dédiée. PR #221 : https://github.com/bkontao-crypto/Ika-so/pull/221 (brouillon, non fusionnée). CI push #48392053629 réussie sur le HEAD code/test : `npm ci`, `npm run stamp-sw:check`, `npm test` ; 1 063 tests réussis, 0 échec, 0 ignoré. La CI PR #48392542422 relance la suite. Les tests automatisés ne remplacent pas la recette navigateur/Android, non effectuée. Aucun SQL, migration, donnée, secret, Render, Neon ou production modifié. La fusion et le déploiement nécessitent un accord distinct du propriétaire.

## 8. Limites connues à suivre

- Les endpoints sources ont des plafonds historiques : demandes annonceur 100, demandes de mise à la une 100, Premium 200 ; la modération renvoie toutes les annonces en attente. La file affiche un avertissement lorsque le total serveur dépasse les lignes chargées. Une pagination serveur complète de ces trois domaines pourra être traitée si nécessaire dans une suite autorisée.
- Les règles CSS mobiles sont présentes, mais la recette visuelle sur Android/téléphone et desktop n'a pas été exécutée.


## Addendum de réconciliation — 10/12/2026

- PR #221 confirmée fusionnée dans `main` le 09/12/2026 à 23:12:12 UTC ; commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`.
- CI post-fusion sur ce commit : runs #4667, #4628 et #4627 réussis.
- Les limites des sources restent présentes : plafonds de lecture côté serveur pour les demandes annonceur, mise à la une et Premium ; l'interface avertit lorsque le total serveur dépasse les lignes chargées.
- Les filtres/pagination et la recette responsive visuelle ne sont pas certifiés par la CI. Les tests visuels/mobile sont reportés à la demande du propriétaire.
- Aucun SQL, migration, donnée, secret, Render, Neon, production ou déploiement n'a été modifié ou vérifié.
