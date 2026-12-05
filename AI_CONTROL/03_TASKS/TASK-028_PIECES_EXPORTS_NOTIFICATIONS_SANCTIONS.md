# TASK-028 — Pièces privées, exports, notifications et sanctions

Date : 05 décembre 2026  
Branche : `audit/task-028-docs-exports-notifications-sanctions-2026-12-05`

## Objectif
Poursuivre la matrice HTTP et vérifier les services métier des quatre domaines : pièces privées, exports, notifications collectives et sanctions.

## Réalisé
- Ajout de `Cache-Control: no-store` sur :
  - `GET /staff/trust` ;
  - `GET /staff/proofs/:id/file` ;
  - `GET /staff/advertiser-applications` ;
  - `GET /staff/owner/report.pdf` ;
  - `GET /staff/owner/listings.csv` ;
  - `GET /staff/owner/export.csv`.
- Tests HTTP ajoutés pour les modules de pièces privées, les autorisations des exports, la non-mise en cache et la diffusion de notifications/newsletters.
- Nouveau test de service `test/moderation-sanctions.test.js` couvrant hiérarchie, interdiction de bannissement par MODERATOR, durée maximale et atomicité transactionnelle des effets du bannissement.
- Rapport détaillé : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-028_PIECES_EXPORTS_NOTIFICATIONS_SANCTIONS.md`.

## Résultats de code confirmés
- Consultation des pièces : contrôle de permission, vérification d'appartenance au dossier et journalisation.
- Documents agence : permission supplémentaire `trust.agency_badge`.
- Exports : délégations Owner et permissions service ; trois réponses export corrigées pour `no-store`.
- Broadcast/newsletter : permission `owner.stats`, réservée au SUPERADMIN ; broadcast transactionnel et audité ; newsletter limitée aux abonnés consentants.
- Sanctions : contrôle hiérarchique, effets compte/annonces/sessions et audit dans une transaction.

## Décision métier validée par le propriétaire
- 05/12/2026 : maintien de la restriction actuelle pour les pièces d'identité des demandes annonceur.
- MODERATOR : accès refusé, sans délégation exceptionnelle.
- ADMIN/SUPERADMIN : accès selon module `agencies` et permissions de service ; pour les dossiers `AGENCE`, `trust.agency_badge` reste obligatoire.
- Les tests HTTP du lot couvrent cette règle ; aucune modification de permission n'est demandée.

## Validation
- CI de la PR #185 : réussie sur son HEAD `76991e6e8eb6931c60eeb042bf1557889b1f1a42`.
- CI TASK-028 : en attente sur le HEAD final.
- Les nouveaux tests de route et le test de service ne remplacent pas une recette PostgreSQL bout en bout sur base jetable.

## À poursuivre
1. Vérifier CI TASK-028.
2. Étendre la matrice aux routes de messagerie privée, webhooks et notifications ciblées.
3. Contrôler les journaux d'audit secondaires et les mutations non atomiques.
4. Vérifier sauvegarde/restauration sur base jetable.
5. Revue de sécurité navigateur/Android et recette fonctionnelle.

## Exclusions
Aucune fusion, aucun déploiement, aucune migration réelle, aucun accès production, aucun secret consulté. Justificatifs et politique de conservation inchangés ; aucune purge.
