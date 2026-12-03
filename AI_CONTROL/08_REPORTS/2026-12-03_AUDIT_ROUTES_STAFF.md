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

Répartition après la correction des API statistiques : 112 déclarations comportent une garde explicite (`requireOwnerGate`, `requireOwnerModule`, `requirePermission` ou `requireStaff`) ; 103 déclarations vérifient la session dans le routeur puis confient la permission métier au service appelé. La boucle CSV/PDF ajoute un endpoint runtime dans la seconde catégorie. Cette classification décrit la structure du code, pas une preuve d'autorisation positive/négative pour chaque rôle.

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

### P0-16 — délégations Owner Center et droits réels

La liste `DELEGABLE_MODULES` expose 28 modules à la délégation ADMIN, mais 20 modules ont des routes/services dont les gardes effectives restent SUPERADMIN-only : `dashboard`, `activity`, `overview`, `crm`, `report.pdf`, `premium-funnel`, `regions`, `subscriptions`, `report`, `pipeline`, `trends`, `charts`, `visits`, `complaints`, `incidents`, `marketing`, `campaigns`, `monitoring`, `health` et `agencies`. Les deux premiers passent par `ownerCenter.dashboard/feed` et `requireStaff(SUPERADMIN)` ; les autres utilisent majoritairement `accounts.requirePermission(userId, "owner.stats")`, code SUPERADMIN-only et non délégable.

Les routes de lecture principales utilisent souvent `requireOwnerModule`, puis le service renvoie 403 à un ADMIN pourtant délégué. Certaines sous-routes d'action (visites, détails/traitement des réclamations, incidents, mise à jour/statut des campagnes) n'appliquent actuellement que `requireUser` dans le routeur ; elles restent refusées au niveau service par `owner.stats`, mais il faudra ajouter la garde du module exact avant d'ouvrir ces méthodes à ADMIN.

Le code est donc cohérent avec le caractère non délégable de `owner.stats`, mais contradictoire avec DEC-003 et la matrice qui déclarent ces modules délégables. Les tests `test/permissions-service.test.js` et migration 065 confirment que `owner.stats` doit rester SUPERADMIN-only. Il ne faut pas l'élargir globalement. La correction exige une décision de droits module par module : permissions de lecture dédiées et délégation de module, ou retrait des modules concernés de la liste/UI.

### P0-17 — accès MODERATOR au shell Owner Center

La matrice `docs/etape-1/MATRICE_DROITS.md` indique que MODERATOR et USER n'ont pas accès à l'Owner Center. Pourtant `ownerDelegations.accessFor` renvoie le module `moderation` au MODERATOR, ce qui déclenche le shell ; `public/js/owner/main.js` présente tout rôle non-SUPERADMIN comme « ADMIN · Modules délégués ». L'accès aux tâches de modération est conforme à la fonction du rôle, mais le conteneur et l'étiquette ne correspondent pas à la matrice. Cette contradiction documentaire/métier doit être arbitrée avant une modification de navigation qui pourrait retirer l'interface de modération.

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

La CI du HEAD de cette branche doit être vérifiée après achèvement des commits. Ne pas déclarer les nouveaux tests validés avant la conclusion `success` de `npm ci`, `stamp-sw:check` et `npm test`.

Aucun accès à la base de production, Render ou Neon ; aucune migration réelle ; aucun SMS ou paiement réel ; aucun déploiement ; aucune fusion effectuée par cette intervention.

## 7. Prochaine séquence technique

1. Obtenir la réussite CI sur le HEAD complet de la branche.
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

Correction préparée : `ROLE_PERMISSIONS.ADMIN` n'hérite plus que des permissions de modération de base ; les permissions administratives sensibles restent dans le catalogue et doivent être attribuées individuellement par SUPERADMIN. Les droits SUPERADMIN et les permissions financières non délégables restent inchangés. Migration additive `118_admin_permissions_explicit.sql` et rollback préparés ; aucune migration réelle exécutée.

Contrôles complémentaires : `/staff/moderation-audit` et son export PDF exigent `audit.read` ; `/staff/rules` exige le module `rules` pour la lecture, tandis que `PUT /staff/rules` reste SUPERADMIN-only. Les alertes programmées utilisent un module `alerts` distinct de `moderation`.

Les actions de modération et de confiance sans garde de module ont été alignées : hide comment, fermeture d'alerte, images profil, signalements utilisateur/commentaire, révocation badge. `requireTrustAccess` sépare le parcours MODERATOR (module moderation, hors Owner Center) du parcours ADMIN (module trust). Les services filtrent les preuves AGENCE si `trust.agency_badge` n'est pas accordé ; `viewProof` et `decideProof` vérifient la permission correspondant au type de pièce.

Classification après ces corrections : **112 déclarations avec garde explicite + 103 contrôles au service = 215 déclarations statiques**, soit 216 endpoints runtime avec l'export CSV/PDF dynamique. La couverture HTTP couvre désormais les modules report, alerts, rules, trust, moderation, audit et le shell Owner Center. CI du HEAD `294d8bafb2a1e3d418f20dc005cb3eef3f3caf70` : workflow push #2992 en cours et pull_request #2993 en attente au dernier contrôle.


## 3.8 P0-16 — accès effectif aux modules Owner Center délégués

Le décalage entre la matrice de délégation et les gardes `owner.stats` SUPERADMIN-only est corrigé pour les modules de lecture et d'exploitation autorisés : `ownerCenter.dashboard` exige `analytics.read` ; les vues, recherches et exports du journal exigent `audit.read` ; les lectures statistiques (overview, CRM, funnel Premium, régions, abonnements, pipeline, tendances, graphiques, réclamations, marketing, monitoring, santé, agences et rapports) exigent `analytics.read` en plus du module de route.

Les actions d'écriture sont différenciées : pipeline et campagnes exigent `contenu.gerer` ; réclamations, visites et incidents exigent `moderation.review`. Les routes correspondantes vérifient également la délégation du module. Les réglages globaux, pondérations, sauvegardes/restaurations, sécurité du journal, offres et commandes financières restent SUPERADMIN-only. Le dashboard ne divulgue pas son flux détaillé d'activité sans `audit.read`.

Tests HTTP ajoutés : accès refusé si le module manque ; accès refusé si la permission manque ; accès accepté quand module et permission sont présents ; Superadmin conserve l'accès global. Le contrôle des routes passe désormais à **112 gardes explicites + 103 contrôles de service = 215 déclarations statiques** (216 endpoints runtime).
