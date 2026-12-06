# IKA SÔ — TASK-027 : contre-audit des contrôles d'accès staff

Date : 05 décembre 2026  
Base examinée : `main` au commit `d70c88f3840580a8ee91d394ee5662e6704e6817`  
Branche de travail : `audit/task-027-access-http-matrix-2026-12-05`  
Périmètre : contrôle des corrections P0 déjà intégrées, puis ajout de tests HTTP ciblés sur le répertoire des comptes et les sanctions.  
Aucun accès à Render, Neon ou à une base de production ; aucun secret consulté ; aucune migration, purge ou opération réelle.

## 1. Contre-vérification des risques d'accès antérieurs

Les constats anciens des sections 13.5 à 13.16 du rapport d'audit du 02/12 ne doivent plus tous être présentés comme des défauts actuels. Les vérifications du code `main` donnent les résultats suivants :

| Risque historique | État constaté dans main | Preuve / limite |
|---|---|---|
| SUPERADMIN sans emplacement | **Correction présente** : `requireStaff` et `requirePermission` appellent `assertSuperadminSlot`; un SUPERADMIN sans slot PRINCIPAL/SECONDARY valide est refusé. | `accounts.js`, test PostgreSQL `superadmin-mfa-db.test.js`. Les comptes réels de production n'ont pas été consultés. |
| Rétrogradation des titulaires | **Protection présente** : changement de rôle sous verrou consultatif, vérification du slot de l'acteur et protection du dernier titulaire actif. | `moderation.js::setStaffRole`, test du compte historique sans slot et du dernier titulaire. |
| MFA fail-open si la clé manque | **Correction présente** : le service lit d'abord le réglage ; si MFA obligatoire, la clé absente bloque le SUPERADMIN immédiatement et les autres rôles staff après la grâce prévue de 14 jours. | `mfa.js::staffGate`, test PostgreSQL couvrant clé absente et réglage ON/OFF. La présence de la clé dans Render reste non vérifiée. |
| Permissions financières délégables | **Verrou applicatif présent** : `payments.manage`, `premium.decide`, `offres.tarifs` et tous les codes `economie.*` sont non délégables ; ADMIN n'hérite plus de `payments.manage`. | `permissions.js`, `permissions-db.test.js`, migration 117. L'état de la migration dans la base de production n'est pas vérifié. |
| Décisions Premium par MODERATOR | **Garde de service présente** : revue ADMIN minimum ; décision finale et opérations de remboursement SUPERADMIN. | `premium-requests.js` et tests ciblés. |
| Décisions / réglages / purge Badge Étoile | **Garde de service présente** : revue ADMIN ; réglages, décision, révocation et sweep SUPERADMIN. | `star-badge.js`, tests ciblés. Le réglage de conservation des pièces n'a pas été modifié. |
| Accès Owner et modules délégués | **Garde double observée** : route par module Owner et permission métier côté service sur les parcours examinés. | Le contrôle exhaustif des 215 déclarations / 216 endpoints reste à achever ; aucune conclusion globale n'est tirée de ces seuls exemples. |
| Restriction de compte | **Route alignée** : `POST /staff/accounts/:id/status` passe par le module `moderation`; le service exige `moderation.restrict` et applique la hiérarchie de sanction. | La matrice HTTP de cette route n'était pas explicitement couverte dans `p0-security-http.test.js` ; deux tests sont ajoutés dans cette tâche. |
| Répertoire des comptes | **Moindre privilège présent** : `GET /staff/accounts` exige le module `users` puis le rang ADMIN dans le service. | Le test HTTP explicite des refus/accords par rôle est ajouté dans cette tâche. |

## 2. Tests ajoutés sur la branche

Dans `test/p0-security-http.test.js` :
- le helper HTTP accepte maintenant un corps de requête ;
- test du répertoire : USER, MODERATOR et ADMIN sans délégation refusés ; ADMIN avec `users` et SUPERADMIN autorisés ;
- test de sanction : USER, ADMIN sans délégation et ADMIN avec seulement `users` refusés ; MODERATOR, ADMIN avec `moderation` et SUPERADMIN autorisés pour la restriction, sous réserve des contrôles métier du service réel.

Ces tests sont ajoutés au niveau route avec services simulés : ils prouvent l'assemblage des gardes HTTP et ne remplacent pas les tests PostgreSQL du service réel. La CI de cette branche doit encore les exécuter.

## 3. Risques qui restent ouverts

1. **P0-19 — matrice HTTP exhaustive** : les 215 déclarations statiques / 216 endpoints runtime ne disposent pas tous d'une matrice positive/négative complète par USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation exacte, SUPERADMIN, compte restreint/banni et MFA. Le filet statique et le test 401 sans session ne suffisent pas à prouver chaque permission métier.
2. **État de production non vérifié** : slots Superadmin historiques, valeur effective de `mfa_required`, présence de `MFA_ENCRYPTION_KEY` et état des migrations 117/118/120. Aucune consultation de secrets ou base réelle n'a été effectuée.
3. **Conservation des justificatifs** : gel de toute modification maintenu jusqu'à validation juridique locale écrite. Le défaut du code `retentionDays=0` n'est pas une preuve de la valeur runtime stockée en production. Aucune purge ne doit être exécutée.
4. **Validation APDP / analytique** : modèle de collecte, consentement et textes restent à valider ; ne pas activer de nouveaux identifiants visiteurs/sessions sur la seule base de cet audit.
5. **Sauvegarde/restauration** : la validation réelle doit se faire uniquement sur une instance PostgreSQL jetable techniquement identifiée ; aucun test de restauration réel n'est déclaré.
6. **Journaux et atomicité** : contre-vérification complémentaire effectuée après la rédaction initiale : migration `132_moderation_audit_append_only.sql`, rollback et test PostgreSQL `test/moderation-audit-append-only-pg.test.js` sont bien présents dans `main`. Cela établit la protection SQL prévue dans le code du dépôt, pas que la migration 132 a été appliquée en production. Les mutations/audits non atomiques repérés le 04/12 restent à examiner action par action.

## 4. Suite technique

- Migration 132 E09 : présente dans `main` avec trigger contre UPDATE/DELETE/TRUNCATE et test PostgreSQL dédié ; application sur la base de production non vérifiée.
- Attendre et vérifier la CI du HEAD de cette branche.
- Étendre ensuite les tests HTTP par lots, en priorité aux routes qui lisent des pièces privées, changent les rôles, modifient des comptes, déclenchent des paiements ou exportent des données.
- Pour chaque lot : rapprocher route → gate Owner → permission → garde de service → effet SQL → audit ; tester refus et autorisations ; mettre à jour les matrices et le suivi.
- Traiter séparément les risques non liés aux droits : E09/journaux, restauration jetable, intégrations fournisseurs et recette navigateur/Android.

## 5. Garde-fous

- Aucune modification de `main`, aucune fusion ni aucun déploiement.
- Aucune migration réelle, aucun accès Render/Neon/production, aucun secret lu.
- Aucun réglage de Badge Étoile ni aucune pièce justificative modifiés ; aucune purge.
- PR à maintenir en brouillon jusqu'à CI et revue ; fusion et déploiement réservés au propriétaire.


## 6. Lot complémentaire — changement de rôle staff (06/12/2026)

- Branche dédiée créée depuis `main` au commit `f251f196366c0bba1f2228d4208dfcc9f135498a`.
- Ajout dans `test/p0-security-http.test.js` d'un test HTTP de `POST /staff/accounts/:id/role` : USER, MODERATOR et ADMIN sont refusés ; SUPERADMIN atteint le service.
- Le service simulé dans ce test vérifie explicitement le rang SUPERADMIN et confirme qu'aucune mutation n'est appelée pour les trois rôles refusés.
- Limite : test d'assemblage HTTP avec service simulé. Les invariants métier (slots PRINCIPAL/SECONDARY, auto-modification, dernier titulaire, verrou transactionnel et audit atomique) restent couverts séparément par les tests du service, notamment `test/superadmin-mfa-db.test.js` et les tests de modération.
- CI sur le HEAD final : en attente ; aucun résultat de test n'est revendiqué à cette étape.
- Aucun changement applicatif, migration, donnée de production, secret, déploiement ou fusion.


## 7. Lot HTTP — pièces justificatives Agence (06/12/2026)

### Résultat du contre-audit
La route `GET /staff/advertiser-applications/:id/documents/:documentId` applique une garde Owner `agencies`. Le service `advertiserApplications.viewDocument` exige ensuite `moderation.review` et, si le dossier est de type `AGENCE`, `trust.agency_badge`. La réponse est configurée `Cache-Control: no-store` et le service journalise la consultation.

### Lacune de preuve corrigée
Le test HTTP P0-19 simulait auparavant `viewDocument` par un simple succès : il vérifiait la garde de module, mais ne prouvait pas les refus dus aux permissions métier du service. Le simulateur vérifie désormais les permissions cumulées et les cas suivants :
- utilisateur, MODERATOR et ADMIN sans délégation agencies : refus ;
- ADMIN avec agencies seul : refus faute de `moderation.review` ;
- ADMIN avec agencies + `moderation.review` : refus faute de `trust.agency_badge` sur un document AGENCE ;
- ADMIN avec agencies + les deux permissions : autorisé ;
- SUPERADMIN : autorisé.

### Limites
- Test HTTP avec service simulé : vérifie le chaînage route/service et les refus attendus, pas le stockage SQL réel ni la lecture effective du fichier.
- La règle existante MODERATOR sans accès aux pièces d'identité annonceur est conservée.
- Aucun document réel, compte réel ou secret consulté ; aucune modification de rétention.
- CI du nouveau lot à confirmer sur le HEAD final de sa PR.
