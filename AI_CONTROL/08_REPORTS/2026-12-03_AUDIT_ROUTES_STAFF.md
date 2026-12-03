# IKA SÔ — Audit approfondi des routes administratives

Date : 03 décembre 2026  
Branche de travail : `audit/phase-0-staff-routes-2026-12-03`  
PR : https://github.com/bkontao-crypto/Ika-so/pull/140  
Base applicative : `main` au commit `c9fbe42fb85378f72c1b478e2a210b2087142fca`  
Périmètre : routes `/staff/*`, contrôles d'accès, services sensibles et tests associés.

## 1. Référentiel métier

L'Ordonnance consolidée IKA SÔ v1.0 impose :
- contrôle serveur de toutes les permissions et refus par défaut ;
- séparation des rôles USER, MODERATOR, ADMIN et SUPERADMIN ;
- absence de privilèges administratifs automatiques pour MODERATOR ;
- aucune création/promotion de SUPERADMIN par ADMIN ;
- séparation des données privées entre agences ;
- validation d'une fonctionnalité uniquement après vérification de l'interface, du serveur, de la base, des permissions, des tests et de la compatibilité des comptes existants.

La décision propriétaire Option A réserve les décisions Premium et les opérations financières sensibles au SUPERADMIN. Les ADMIN n'accèdent qu'aux modules et permissions explicitement délégués.

## 2. Inventaire des routes

L'extraction du routeur `server/routes/index.js` recense 216 endpoints `/staff/*` (215 déclarations statiques) :

| Méthode | Nombre |
|---|---:|
| GET | 95 |
| POST | 90 |
| PUT | 29 |
| DELETE | 2 |
| **Total runtime** | **216** |

Répartition après la correction des API statistiques : 113 déclarations comportent une garde explicite (`requireOwnerGate`, `requireOwnerModule`, `requirePermission` ou `requireStaff`) ; 102 déclarations vérifient la session dans le routeur puis confient la permission métier au service appelé. La boucle CSV/PDF ajoute un endpoint runtime dans la seconde catégorie. Cette classification décrit la structure du code, pas une preuve d'autorisation positive/négative pour chaque rôle.

## 3. Vérifications et corrections réalisées sur la branche

### 3.1 Renforcement du filet de tests des 216 endpoints

`test/staff-routes-guard.test.js` exige maintenant exactement 216 endpoints enregistrés et exactement 215 déclarations statiques de routes extraites du routeur. Il vérifie que chaque route refuse une requête sans session avec 401 sans atteindre un service.

Pour les routes sans garde explicite dans le routeur, le contrôle statique exige une garde sur chaque appel métier identifié qui reçoit l'identité de l'acteur. L'ancien contrôle acceptait la route dès qu'au moins un des appels de service était gardé ; cette règle pouvait laisser passer un appel secondaire non contrôlé. Le journal secondaire `moderationAudit.log` est exclu de cette vérification car il n'autorise pas l'action métier.

Limite : ce contrôle statique ne prouve pas que la permission métier est la bonne pour chaque rôle ; les tests HTTP par rôle doivent être étendus à l'ensemble des opérations.

### 3.2 Protection du répertoire des comptes

Constat : `moderation.listAccounts` renvoyait nom complet, téléphone, rôle et état du compte et n'exigeait que `moderation.review`, permission attribuée au MODERATOR. Le périmètre métier de l'ordonnance décrit la gestion des membres du côté ADMIN ; le rôle MODERATOR est limité aux annonces, contenus, documents et demandes de renseignements.

Correction préparée :
- `GET /staff/accounts` exige `requireOwnerModule("users")` ;
- `moderation.listAccounts` exige également `accounts.requireStaff(userId, "ADMIN")` avant toute lecture ;
- un ADMIN doit donc avoir le module `users` explicitement délégué ; SUPERADMIN conserve l'accès ; MODERATOR est refusé avant lecture des coordonnées ;
- `POST /staff/accounts/:id/status` reste séparé dans le module `moderation` et le service vérifie `moderation.restrict` ainsi que la hiérarchie du compte cible (`assertCanSanction`).

Tests ajoutés/actualisés : HTTP USER, MODERATOR, ADMIN sans délégation, ADMIN avec `users`, ADMIN avec `moderation`, SUPERADMIN ; test service confirmant qu'un MODERATOR refusé ne déclenche aucune requête de lecture du répertoire.

## 4. Contrôles sensibles déjà présents après la fusion P0

Lecture des services et des tests sur `main` :

- `ownerDelegations.gate` : SUPERADMIN global ; ADMIN sur délégation explicite ; MODERATOR uniquement sur `moderation` ; aucun accès implicite aux modules `agencies`, `trust` ou `payments`.
- `premium-requests.js` : revue de dossier ADMIN minimum ; décision et opérations de remboursement réservées au SUPERADMIN.
- `star-badge.js` : revue ADMIN minimum avec permission `trust.agency_badge` ; décision finale, révocation, balayage et réglages réservés au SUPERADMIN.
- `accounts.requireStaff` et `accounts.requirePermission` refusent un compte SUPERADMIN sans emplacement `PRINCIPAL` ou `SECONDARY`.
- `moderation.setStaffRole` protège les emplacements et le dernier titulaire actif ; aucune promotion par ADMIN.
- `mfa.staffGate` applique un refus fail-closed lorsque l'obligation MFA est active, le délai de grâce écoulé et la clé de chiffrement absente. La présence effective de la clé dans Render n'a pas été vérifiée.
- Les permissions financières sensibles sont déclarées non délégables dans `server/lib/permissions.js`.

Ces contrôles sont soutenus par des tests ciblés, mais ne remplacent pas la matrice HTTP exhaustive.

## 5. Écarts et travaux non clos

### P0-16 — délégations Owner Center et droits réels — CORRIGÉ SUR LA BRANCHE

Les modules Owner Center déclarés délégables ne s'appuient plus sur le seul owner.stats SUPERADMIN-only. Les routes exigent le module délégué et les services exigent la permission métier correspondante : analytics.read pour les lectures, audit.read pour le journal et ses exports, contenu.gerer pour pipeline/campagnes et moderation.review pour réclamations, visites et incidents. Les réglages globaux, pondérations, sauvegardes/restaurations, journal de sécurité et opérations financières restent SUPERADMIN-only.

Tests HTTP ajoutés pour refus si module ou permission manquent et accès si les deux sont présents. Cette couverture est ciblée et ne constitue pas encore la matrice HTTP exhaustive des 216 endpoints.

### P0-17 — accès MODERATOR au shell Owner Center — CORRIGÉ SUR LA BRANCHE

ownerDelegations.accessFor exige maintenant ADMIN : MODERATOR reçoit 403 sur /staff/owner/access et ne charge plus le shell Owner Center. Ses routes de modération restent disponibles hors du shell via ownerDelegations.gate limité au module moderation. Les tests service et HTTP couvrent le refus du shell et le maintien de l'accès aux actions de modération prévues.

### Matrice HTTP exhaustive

- Les tests HTTP ciblés couvrent Premium, Badge Étoile, demandes Agence/Premium, remboursements, documents privés, blacklist, répertoire et sanctions de comptes.
- Les 215 routes ne disposent pas encore toutes d'un test HTTP positif/négatif pour USER, MODERATOR, ADMIN sans délégation, ADMIN avec la délégation exacte, SUPERADMIN, compte restreint/banni et MFA.
- Les 138 appels de services doivent être revus individuellement ; le contrôle statique renforce le filet mais ne remplace pas cette revue métier.

### Vérifications hors environnement de code

- État réel de `MFA_ENCRYPTION_KEY` dans Render : non consulté.
- Présence et nombre de Superadmin historiques sans emplacement dans la base réelle : non consultés.
- Migration 117 appliquée ou non dans la base cible : non vérifié.
- Sauvegarde réelle et restauration sur instance PostgreSQL jetable : non exécutées.
- Recette navigateur/Android, APDP et validation juridique des durées de conservation : non réalisées.

## 6. CI et état de livraison

CI pull_request #3078, run 47185084636, sur le HEAD 0d563e6fd3b5eb721ffcac25f3f753ef12c0241f : npm ci réussi, npm run stamp-sw:check réussi, 901 tests réussis, 0 échec, 0 ignoré. Le test de route des pondérations a été renforcé pour vérifier qu'aucune erreur de route ne soit masquée par le mini-routeur et que le service soit réellement atteint.

PR #140 est fusionnée dans `main` (commit `041db6d98b993d1c7e8d3d05d3beb9397db7e2cc`) ; CI post-fusion run #3117 réussie. Migration 120 non exécutée ; aucune base de production, Render ou Neon consultés ; aucun secret lu ; aucun SMS ou paiement réel ; aucun déploiement ni opération de production.

## 7. Prochaine séquence technique

1. CI complète réussie sur le HEAD 0d563e6fd3b5eb721ffcac25f3f753ef12c0241f : 901/901 tests, 0 ignoré.
2. Compléter la table des 138 appels de services et les 77 gardes explicites.
3. Cartographier les 20 modules Owner présentant une incohérence de délégation avant de modifier leurs droits.
4. Ajouter des tests HTTP négatifs/positifs par opération et par rôle selon la table validée.
5. Poursuivre ensuite MFA, état Superadmin réel via procédure autorisée, et restauration jetable.



## 3.4 Réduction de l'accès implicite aux API statistiques

Les routes GET `/staff/stats/overview`, `/rankings`, `/advertisers/:id` et `/compare` utilisaient `requireUser` puis des services exigeant `analytics.read`. Or `analytics.read` est inclus directement dans le rôle ADMIN (`ADMIN_ONLY`) et ne dépend pas d'une délégation de module. L'interface associe pourtant la vue `stats` au module `report` (`MODULE_OF.stats = "report"`). Un ADMIN sans délégation `report` pouvait donc contourner le contrôle d'affichage en appelant directement l'API.

Correction préparée : les quatre routes exigent maintenant `requireOwnerModule(req, "report")` avant le service. Les services conservent `analytics.read`. `POST /staff/stats/weights` conserve `owner.stats`, qui est SUPERADMIN-only et non délégable.

Tests HTTP : USER, MODERATOR et ADMIN sans délégation refusés ; ADMIN avec `report` et SUPERADMIN autorisés ; ADMIN avec ou sans `report` refusé sur les pondérations ; SUPERADMIN autorisé.


## 3.5 Séparation des alertes programmées et de la modération

Constat : `/staff/alerts`, `/staff/alerts/:id/suspend` et `/staff/boost-plans` n'avaient aucune délégation Owner au niveau routeur ; les services exigeaient seulement le rang ADMIN. Tous les ADMIN pouvaient donc consulter/suspendre les alertes et lire les plans sans délégation.

Correction préparée : création du module délégable distinct `alerts`, séparé du module `moderation` ; ajout au catalogue de délégation et au mapping UI ; les trois routes exigent maintenant `requireOwnerModule("alerts")`. Le service conserve le rang ADMIN minimum. `PUT /staff/boost-plans/:id` reste SUPERADMIN-only dans le service.

Tests HTTP : USER, MODERATOR, ADMIN sans délégation et ADMIN avec seule délégation `moderation` refusés ; ADMIN avec `alerts` et SUPERADMIN autorisés ; modification des formules globales réservée au SUPERADMIN.


## 3.6 Accès MODERATOR au shell Owner Center

Constat : la matrice `docs/etape-1/MATRICE_DROITS.md` et `matrice-owner-center.json` disent que MODERATOR et USER n'ont aucun accès au Owner Center. Pourtant `ownerDelegations.accessFor` renvoyait `{modules:["moderation"]}` au MODERATOR, ce qui ouvrait le shell et l'étiquetait comme ADMIN dans l'interface.

Correction préparée : `accessFor` exige maintenant le rang ADMIN minimum ; MODERATOR reçoit 403 sur `/staff/owner/access` et ne charge plus le shell. La garde distincte `ownerDelegations.gate/canAccess` continue d'autoriser le MODERATOR uniquement sur les routes du module `moderation`, pour préserver son travail de modération hors Owner Center.

Tests : service `owner-delegations-moderator.test.js` (accessFor refusé, gate moderation autorisé, autres modules refusés) et test HTTP de `/staff/owner/access` pour MODERATOR, ADMIN sans délégation, ADMIN délégué et SUPERADMIN.


## 3.7 Option A — suppression des permissions ADMIN implicites

Constat : `ROLE_PERMISSIONS.ADMIN` héritait automatiquement des permissions administratives sensibles (`trust.agency_badge`, `trust.badge_remove`, `trust.blacklist`, `account.ban`, `audit.read`, `analytics.read`, `contenu.gerer`). Cela contredisait Option A, qui exige un octroi explicite.

Correction préparée : `ROLE_PERMISSIONS.ADMIN` n'hérite plus que des permissions de modération de base ; les permissions administratives sensibles restent dans le catalogue et doivent être attribuées individuellement par SUPERADMIN. Les droits SUPERADMIN et les permissions financières non délégables restent inchangés. Migration additive `120_admin_permissions_explicit.sql` et rollback préparés ; aucune migration réelle exécutée.

Contrôles complémentaires : `/staff/moderation-audit` et son export PDF exigent `audit.read` ; `/staff/rules` exige le module `rules` pour la lecture, tandis que `PUT /staff/rules` reste SUPERADMIN-only. Les alertes programmées utilisent un module `alerts` distinct de `moderation`.

Les actions de modération et de confiance sans garde de module ont été alignées : hide comment, fermeture d'alerte, images profil, signalements utilisateur/commentaire, révocation badge. `requireTrustAccess` sépare le parcours MODERATOR (module moderation, hors Owner Center) du parcours ADMIN (module trust). Les services filtrent les preuves AGENCE si `trust.agency_badge` n'est pas accordé ; `viewProof` et `decideProof` vérifient la permission correspondant au type de pièce.

Classification après ces corrections : **113 déclarations avec garde explicite + 102 contrôles au service = 215 déclarations statiques**, soit 216 endpoints runtime avec l'export CSV/PDF dynamique. La couverture HTTP couvre désormais les modules report, alerts, rules, trust, moderation, audit et le shell Owner Center. CI du HEAD `294d8bafb2a1e3d418f20dc005cb3eef3f3caf70` : workflow push #2992 en cours et pull_request #2993 en attente au dernier contrôle.


## 3.8 P0-16 — accès effectif aux modules Owner Center délégués

Le décalage entre la matrice de délégation et les gardes `owner.stats` SUPERADMIN-only est corrigé pour les modules de lecture et d'exploitation autorisés : `ownerCenter.dashboard` exige `analytics.read` ; les vues, recherches et exports du journal exigent `audit.read` ; les lectures statistiques (overview, CRM, funnel Premium, régions, abonnements, pipeline, tendances, graphiques, réclamations, marketing, monitoring, santé, agences et rapports) exigent `analytics.read` en plus du module de route.

Les actions d'écriture sont différenciées : pipeline et campagnes exigent `contenu.gerer` ; réclamations, visites et incidents exigent `moderation.review`. Les routes correspondantes vérifient également la délégation du module. Les réglages globaux, pondérations, sauvegardes/restaurations, sécurité du journal, offres et commandes financières restent SUPERADMIN-only. Le dashboard ne divulgue pas son flux détaillé d'activité sans `audit.read`.

Tests HTTP ajoutés : accès refusé si le module manque ; accès refusé si la permission manque ; accès accepté quand module et permission sont présents ; Superadmin conserve l'accès global. Le contrôle des routes passe désormais à **113 gardes explicites + 102 contrôles de service = 215 déclarations statiques** (216 endpoints runtime).


## 3.9 Protection explicite des pondérations statistiques

POST /staff/stats/weights appelle maintenant accounts.requirePermission(userId, "owner.stats") directement au niveau route, avant le limiteur et le service ; stats.setWeights conserve son propre contrôle. Le rôle ADMIN, même délégué sur report, ne peut pas modifier les pondérations. Le test HTTP vérifie USER/ADMIN refusés et SUPERADMIN autorisé, et exige que la route atteigne le service sans erreur masquée.

Classification finale de la branche : 113 gardes explicites + 102 contrôles de service = 215 déclarations statiques, soit 216 endpoints runtime.


## 8. Mise à jour du 03/12/2026 — TASK-025 après fusion de la PR #140

- La PR #140 est fusionnée dans `main` ; le contrôle post-fusion `push #3117` est réussi. Aucune mise en production n'en découle.
- L'audit service par service a identifié deux écarts supplémentaires :
  1. `places.createZones` annonçait un ajout « tout ou rien » sans transaction. La validation et les insertions utilisent maintenant `db.transaction` ; un échec SQL au milieu annule le lot. Un test simule l'échec de la deuxième insertion et vérifie qu'aucun lot n'est validé.
  2. Les six routes de gestion des partenaires n'exigeaient que la permission `contenu.gerer` au niveau service, sans la délégation Owner `partners`. Les routes exigent désormais `requireOwnerModule("partners")` et conservent le contrôle métier du service.
- La matrice HTTP ciblée couvre désormais les cas sans module, permission seule, module seul, module + permission, USER, MODERATOR et SUPERADMIN.
- Répartition après correction : **119 déclarations à garde explicite + 96 déclarations à garde service = 215 déclarations statiques**, soit 216 endpoints runtime.
- CI du code TASK-025 : run #3128, HEAD `780668bfb8b39a548e1423e2bfbcb00abf9d64e7` : **913 tests réussis, 0 échec, 0 ignoré** ; installation `npm ci` et contrôle `stamp-sw:check` réussis.
- Limite : la revue exhaustive des 96 contrôles au niveau service et les tests positifs/négatifs de chacun des 216 endpoints restent ouverts. Les contrôles Render/Neon, la recette navigateur/Android et la restauration sur base jetable ne sont pas effectués.
- Aucun déploiement, aucune migration réelle, aucune fusion de TASK-025, aucun accès de production ou secret.


## 9. Mise à jour TASK-025 — lot 2 (03/12/2026)

- PR #141 / lot 1 fusionnée par le propriétaire dans `main`, merge commit `91179fbe5aa92f435deef46b8eb39b253f3585be`.
- Branche lot 2 : `audit/task-025-batch-2-2026-12-03`, basée sur ce commit.
- Défaut corrigé : `reviews.hide` exécutait la mise à jour de l'avis, la clôture des signalements et l'audit hors transaction commune. En cas d'échec intermédiaire, l'état pouvait être partiel. Les trois opérations sont maintenant réunies dans une transaction.
- Défaut corrigé : `reviews.dismissReports` pouvait journaliser le traitement d'un identifiant d'avis inexistant. Le service verrouille maintenant l'avis, vérifie son existence et renvoie 404 avant toute modification/audit si absent.
- Tests ajoutés : `test/reviews-moderation-atomic.test.js` couvre la transaction, le 404, la permission `moderation.review`, l'audit transactionnel et le rollback après échec.
- CI HEAD `26d58d12108d3db9b2be648c5ce81762975e5425`, run #3152 : **919 tests réussis, 0 échec, 0 ignoré** ; `npm ci` et `stamp-sw:check` réussis.
- Revue ciblée complémentaire : geo, advertiser-center, reviews, alerts, site-header, home-forms, homepage-settings, owner-delegations, permission-grants et rule-exceptions. Les contrôles service examinés sont documentés dans la matrice des 96 routes.
- Restant : revue exhaustive des 96 déclarations, tests HTTP positifs/négatifs des 216 endpoints, contrôle complet des comptes bannis/restricts/MFA et vérification de l'isolation des données. Aucune recette réelle navigateur/Android ni test sur production.
- Aucune migration réelle, aucun déploiement, aucune fusion du lot 2, aucun accès Render/Neon/production, aucun secret consulté.
