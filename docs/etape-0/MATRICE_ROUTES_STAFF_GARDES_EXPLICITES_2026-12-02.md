# Matrice des routes staff avec garde explicite

Date : 2 décembre 2026  
Commit de référence : `4cac64495347b1ec2bb3d01c46a28457a22e5033`  
Source : `server/routes/index.js`

## Objet et limites

Cette extraction recense les 119 déclarations de routes `/staff/*` dont le bloc contient explicitement `requireOwnerGate`, `requireOwnerModule`, `requirePermission` ou `requireStaff`. Les gardes de service supplémentaires ne sont pas toutes représentées dans la colonne garde. La présence d'une garde de route ne prouve pas que le service applique le bon niveau de droit ; les services doivent être vérifiés séparément.

La matrice des 96 déclarations à garde déléguée est dans `MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md`. Les deux documents réunis couvrent l'inventaire du routeur principal, mais ne constituent pas encore une preuve de test HTTP sur chaque route.

## Routes

| Ligne | Méthode | Route | Garde(s) explicite(s) | Appel(s) repéré(s) |
|---:|---|---|---|---|
| 262 | POST | `/staff/accounts/:id/reset-link` | `requireOwnerModule(users)` | `accounts.staffResetLink` |
| 704 | GET | `/staff/featured-requests` | `requireOwnerGate(moderation)` | `featuredRequests.listForStaff` |
| 705 | POST | `/staff/featured-requests/:id/decision` | `requireOwnerGate(moderation)` | `featuredRequests.decide` |
| 719 | GET | `/staff/advertiser-applications/:id/documents/:documentId` | `requireOwnerGate(agencies)` | `advertiserApplications.viewDocument` |
| 723 | GET | `/staff/advertiser-applications` | `requireOwnerGate(agencies)` | `advertiserApplications.listForStaff` |
| 724 | POST | `/staff/advertiser-applications/:id/decide` | `requireOwnerGate(agencies)` | `advertiserApplications.decide` |
| 806 | GET | `/staff/discover/reports` | `requireOwnerModule(moderation)` | `services.discover.reported` |
| 807 | POST | `/staff/discover/:id/hide` | `requireOwnerGate(moderation)` | `services.discover.hide` |
| 808 | POST | `/staff/discover/:id/dismiss` | `requireOwnerGate(moderation)` | `services.discover.dismiss` |
| 814 | POST | `/staff/discover/:id/restore` | `requireOwnerGate(moderation)` | `services.discover.restore` |
| 957 | GET | `/staff/alerts` | `requireOwnerModule(alerts)` | `services.alerts.listAll` |
| 958 | POST | `/staff/alerts/:id/suspend` | `requireOwnerModule(alerts)` | `services.alerts.suspend` |
| 959 | GET | `/staff/boost-plans` | `requireOwnerModule(alerts)` | `services.alerts.plans` |
| 1032 | GET | `/staff/superadmin-settings` | `requireStaff(requireUser(req)` | `accounts.requireStaff`, `superadminSettings.getAll` |
| 1037 | GET | `/staff/superadmin-settings/:key` | `requireStaff(requireUser(req)` | `accounts.requireStaff`, `superadminSettings.get` |
| 1043 | PUT | `/staff/superadmin-settings/:key` | `requireStaff(staffId, "SUPERADMIN")` | `accounts.requireStaff`, `superadminSettings.set`, `moderationAudit.log` |
| 1079 | GET | `/staff/requests-hub` | `requireStaff(userId, "MODERATOR")` | `services.accounts.requireStaff`, `services.requestsHub.summary` |
| 1095 | GET | `/staff/star-badge-settings` | `requireOwnerGate(trust)` | `starBadge.settings` |
| 1096 | PUT | `/staff/star-badge-settings` | `requireOwnerGate(trust)` | `starBadge.saveSettings` |
| 1097 | GET | `/staff/star-badge-requests` | `requireOwnerGate(trust)` | `starBadge.listForStaff` |
| 1098 | POST | `/staff/star-badge-requests/:id/steps/:step` | `requireOwnerGate(trust)` | `starBadge.completeStep` |
| 1099 | POST | `/staff/star-badge-requests/:id/steps/:step/undo` | `requireOwnerGate(trust)` | `starBadge.undoStep` |
| 1100 | POST | `/staff/star-badge-requests/:id/decision` | `requireOwnerGate(trust)` | `starBadge.decide` |
| 1101 | POST | `/staff/star-badge-requests/:id/revoke` | `requireOwnerGate(trust)` | `starBadge.revoke` |
| 1102 | POST | `/staff/star-badge-sweep` | `requireOwnerGate(trust)` | `starBadge.sweep` |
| 1103 | GET | `/staff/star-badge-requests/:id/documents/:docId` | `requireOwnerGate(trust)` | `starBadge.viewDocument` |
| 1105 | GET | `/staff/premium-requests` | `requireOwnerGate(payments)` | `premiumRequests.listForStaff` |
| 1106 | POST | `/staff/premium-requests/:id/steps/:step` | `requireOwnerGate(payments)` | `premiumRequests.completeStep` |
| 1107 | POST | `/staff/premium-requests/:id/steps/:step/undo` | `requireOwnerGate(payments)` | `premiumRequests.undoStep` |
| 1108 | POST | `/staff/premium-refunds/:id/steps/:step` | `requireOwnerGate(payments)` | `premiumRequests.completeRefundStep` |
| 1109 | POST | `/staff/premium-refunds/:id/steps/:step/undo` | `requireOwnerGate(payments)` | `premiumRequests.undoRefundStep` |
| 1110 | POST | `/staff/premium-requests/:id/decision` | `requireOwnerGate(payments)` | `premiumRequests.decide` |
| 1140 | GET | `/staff/offers` | `requireOwnerGate(payments)` | `payments.adminOffers` |
| 1141 | POST | `/staff/offers/:id` | `requireOwnerGate(payments)` | `payments.setOffer` |
| 1142 | GET | `/staff/payments/reconcile` | `requireOwnerGate(payments)` | `payments.reconcile` |
| 1143 | POST | `/staff/payments/:id/refund` | `requireOwnerGate(payments)` | `payments.markRefunded` |
| 1165 | GET | `/staff/site-footer` | `requirePermission(requireUser(req)` | `accounts.requirePermission`, `siteHeader.getFooter` |
| 1244 | GET | `/staff/moderation-audit.pdf` | `accounts.requirePermission(audit.read)` | `accounts.requireStaff`, `moderationAudit.list`, `res.send` |
| 1253 | GET | `/staff/queue` | `requireOwnerGate(moderation)` | `moderation.queue` |
| 1255 | GET | `/staff/moderation-audit` | `accounts.requirePermission(audit.read)` | `accounts.requireStaff`, `moderationAudit.list` |
| 1268 | GET | `/staff/owner/dashboard` | `requireOwnerModule(dashboard)` | `ownerCenter.dashboard` |
| 1271 | GET | `/staff/owner/users` | `requireOwnerModule(users)` | `userCenter.directory` |
| 1272 | GET | `/staff/owner/users/aggregates` | `requireOwnerModule(users)` | `userCenter.aggregates` |
| 1273 | GET | `/staff/owner/users/export.csv` | `requireOwnerModule(users)` | `limiter.hit`, `userCenter.exportCsv`, `res.send` |
| 1282 | GET | `/staff/owner/users/:id/analysis` | `requireOwnerModule(users)` | `userCenter.analysis`, `Promise.all`, `premiumRequests.historyForAccount`, `services.ruleExceptions.listForUser` |
| 1290 | POST | `/staff/owner/users/:id/rule-exceptions` | `requireOwnerGate(users)` | `services.ruleExceptions.grant` |
| 1291 | POST | `/staff/owner/users/:id/premium-unlimited` | `requireOwnerGate(users)` | `services.ruleExceptions.setPremiumUnlimited` |
| 1292 | POST | `/staff/rule-exceptions/:id/revoke` | `requireOwnerGate(users)` | `services.ruleExceptions.revoke` |
| 1295 | GET | `/staff/rules` | `requireOwnerModule(rules)` | `accounts.requireStaff`, `services.ruleExceptions.official`, `Object.entries` |
| 1301 | GET | `/staff/owner/activity/catalog` | `requireOwnerModule(activity)` | `ownerCenter.catalog` |
| 1302 | GET | `/staff/owner/activity/summary` | `requireOwnerModule(activity)` | `ownerCenter.summary` |
| 1303 | GET | `/staff/owner/activity/connections` | `requireOwnerModule(activity)` | `ownerCenter.connections` |
| 1305 | GET | `/staff/owner/activity/connections.${format}` | `requireOwnerModule(activity)` | `ownerCenter.exportConnections` |
| 1315 | GET | `/staff/owner/activity/trace` | `requireOwnerModule(activity)` | `ownerCenter.trace` |
| 1316 | GET | `/staff/owner/activity/export.pdf` | `requireOwnerModule(activity)` | `ownerCenter.exportPdf` |
| 1325 | GET | `/staff/owner/activity/export.csv` | `requireOwnerModule(activity)` | `ownerCenter.exportCsv` |
| 1334 | GET | `/staff/owner/activity` | `requireOwnerModule(activity)` | `ownerCenter.feed` |
| 1409 | GET | `/staff/owner/observatory` | `requireOwnerModule(observatory)` | `observatory.report` |
| 1410 | GET | `/staff/owner/overview` | `requireOwnerModule(overview)` | `stats.ownerOverview` |
| 1411 | GET | `/staff/owner/crm` | `requireOwnerModule(crm)` | `stats.crmOverview` |
| 1412 | GET | `/staff/owner/report.pdf` | `requireOwnerModule(report.pdf)` | `stats.reportPdf`, `res.send` |
| 1419 | GET | `/staff/owner/premium-funnel` | `requireOwnerModule(premium-funnel)` | `stats.premiumFunnel` |
| 1420 | GET | `/staff/owner/regions` | `requireOwnerModule(regions)` | `stats.regionsOverview` |
| 1426 | GET | `/staff/owner/subscriptions` | `requireOwnerModule(subscriptions)` | `stats.subscriptionsOverview` |
| 1429 | GET | `/staff/owner/report` | `requireOwnerModule(report)` | `stats.fullReport` |
| 1445 | GET | `/staff/owner/pipeline` | `requireOwnerModule(pipeline)` | `stats.crmPipeline` |
| 1446 | POST | `/staff/owner/pipeline` | `requireOwnerModule(pipeline)` | `stats.createPipelineItem` |
| 1447 | POST | `/staff/owner/pipeline/:id/stage` | `requireOwnerModule(pipeline)` | `stats.updatePipelineStage` |
| 1454 | GET | `/staff/owner/trends` | `requireOwnerModule(trends)` | `stats.trends` |
| 1455 | GET | `/staff/owner/charts` | `requireOwnerModule(charts)` | `stats.chartData` |
| 1456 | POST | `/staff/owner/visits/:id/status` | `requireOwnerModule(visits)` | `stats.updateVisitStatus` |
| 1466 | GET | `/staff/owner/complaints/:id` | `requireOwnerModule(complaints)` | `stats.getComplaint` |
| 1467 | POST | `/staff/owner/complaints/:id/assign` | `requireOwnerModule(complaints)` | `stats.assignComplaint` |
| 1468 | POST | `/staff/owner/complaints/:id/comment` | `requireOwnerModule(complaints)` | `stats.addComplaintComment` |
| 1469 | POST | `/staff/owner/complaints/:id/close` | `requireOwnerModule(complaints)` | `stats.closeComplaint` |
| 1470 | POST | `/staff/owner/complaints/:id/resolve` | `requireOwnerModule(complaints)` | `stats.resolveComplaint` |
| 1471 | GET | `/staff/owner/incidents` | `requireOwnerModule(incidents)` | `stats.listIncidents` |
| 1472 | POST | `/staff/owner/incidents` | `requireOwnerModule(incidents)` | `stats.createIncident` |
| 1473 | POST | `/staff/owner/incidents/:id/resolve` | `requireOwnerModule(incidents)` | `stats.resolveIncident` |
| 1474 | GET | `/staff/owner/complaints` | `requireOwnerModule(complaints)` | `stats.complaintsOverview` |
| 1482 | PUT | `/staff/owner/campaigns/:id` | `requireOwnerModule(campaigns)` | `stats.updateCampaign` |
| 1483 | POST | `/staff/owner/campaigns/:id/status` | `requireOwnerModule(campaigns)` | `stats.setCampaignStatus` |
| 1484 | GET | `/staff/owner/marketing` | `requireOwnerModule(marketing)` | `stats.marketingOverview` |
| 1485 | POST | `/staff/owner/campaigns` | `requireOwnerModule(campaigns)` | `stats.createCampaign` |
| 1486 | GET | `/staff/owner/monitoring` | `requireOwnerModule(monitoring)` | `stats.advancedMonitoring` |
| 1487 | GET | `/staff/owner/health` | `requireOwnerModule(health)` | `stats.health` |
| 1488 | GET | `/staff/owner/agencies` | `requireOwnerModule(agencies)` | `stats.agenciesOverview` |
| 1489 | GET | `/staff/owner/listings.csv` | `requireOwnerModule(report)` | `stats.listingsReportCsv` |
| 1495 | GET | `/staff/owner/listings.pdf` | `requireOwnerModule(report.pdf)` | `stats.listingsReportPdf` |
| 1502 | GET | `/staff/owner/export.csv` | `requireOwnerModule(report)` | `stats.ownerExportCsv` |
| 1508 | GET | `/staff/stats/overview` | `requireOwnerModule(report)` | `stats.overview` |

## Points de contrôle

- `requireOwnerGate` permet au MODERATOR de passer le contrôle de module pour les opérations historiques de modération ; le service vérifie ensuite la permission métier.
- `requireOwnerModule` autorise SUPERADMIN, ADMIN avec module délégué et, pour le module `moderation`, MODERATOR. La matrice Owner Center indique pourtant que les modérateurs n'ont pas accès au shell Owner Center : incohérence documentée dans le rapport.
- Les services `ownerCenter` restent Superadmin-only et `owner.stats` est SUPER_ONLY/NON_DELEGABLE ; plusieurs routes marquées délégables ne fonctionnent donc pas pour ADMIN malgré une délégation.
- `GET /staff/accounts` expose le répertoire (nom, téléphone, rang, état) : `requireOwnerModule(users)` et `moderation.listAccounts` impose `requireStaff(ADMIN)`. Seul ADMIN avec délégation `users` ou SUPERADMIN peut consulter ; MODERATOR est refusé avant lecture.
- `POST /staff/accounts/:id/status` reste dans le module `moderation` avec `moderation.restrict` et `assertCanSanction`. MODERATOR peut restreindre un rang inférieur ; ADMIN doit avoir la délégation `moderation` et l'octroi `account.ban` pour bloquer ; SUPERADMIN conserve l'accès global.
- Les routes de sauvegarde, réglages globaux, journal de sécurité et délégations doivent rester Superadmin-only.
- Les contrôles d'accès doivent être validés par tests HTTP avec USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation, SUPERADMIN, compte restreint/banni et MFA.

Aucun code applicatif ni test n'a été exécuté pour produire cette extraction ; aucun accès à la production.


> Mise à jour 03/12/2026 : la route POST /staff/stats/weights est classée ici, car elle exige maintenant explicitement owner.stats au niveau route. Répartition finale : 113 gardes explicites / 102 contrôles service.

## Mise à jour 03/12/2026 — statistiques API
- Les quatre routes GET `/staff/stats/overview`, `/rankings`, `/advertisers/:id` et `/compare` exigent maintenant `requireOwnerModule(report)` en plus de `analytics.read` au service. L'interface `public/js/owner/main.js` associe la vue `stats` au module `report` ; un ADMIN sans délégation ne peut donc plus contourner le masquage UI en appelant directement ces API.
- `POST /staff/stats/weights` conserve `owner.stats`, permission SUPERADMIN-only et non délégable.


## Mise à jour 03/12/2026 — module Alertes programmées
- `GET /staff/alerts`, `POST /staff/alerts/:id/suspend` et `GET /staff/boost-plans` exigent maintenant le module dédié `alerts`. Il est distinct de `moderation` : un MODERATOR ne voit plus la page Alertes programmées ; un ADMIN doit recevoir `alerts` dans ses délégations.
- `PUT /staff/boost-plans/:id` reste protégé par `requireStaff(SUPERADMIN)` dans le service ; l'édition des formules globales n'est pas délégable.

- Le shell `/staff/owner/access` exige ADMIN ; MODERATOR n'accède pas à Owner Center mais conserve les routes de modération qui utilisent `requireOwnerGate(moderation)`.
- `requireTrustAccess` permet aux MODERATOR d'examiner les pièces personnelles dans le périmètre moderation ; les ADMIN doivent disposer du module trust. Les dossiers AGENCE exigent en plus `trust.agency_badge` côté service.


## Extension des modules Owner Center délégués — 03/12/2026

| 1512 | GET | `/staff/stats/rankings` | `requireOwnerModule(report)` | `stats.rankings` |
| 1516 | GET | `/staff/stats/advertisers/:id` | `requireOwnerModule(report)` | `stats.advertiserSheet` |
| 1520 | GET | `/staff/stats/compare` | `requireOwnerModule(report)` | `stats.compareAdvertisers` |
| 1524 | POST | `/staff/stats/weights` | `accounts.requirePermission(owner.stats)` | `stats.setWeights` |
| 1530 | GET | `/staff/accounts` | `requireOwnerModule(users)` | `moderation.listAccounts` |
| 1532 | POST | `/staff/listings/:id/decision` | `requireOwnerGate(moderation)` | `moderation.decide`, `moderationAudit.log`, `action.toLowerCase` |
| 1540 | POST | `/staff/listings/:id/feature` | `requireOwnerGate(moderation)` | `moderation.setFeatured`, `moderationAudit.log` |
| 1547 | POST | `/staff/reports/:id/dismiss` | `requireOwnerGate(moderation)` | `moderation.dismissReport`, `moderationAudit.log` |
| 1553 | POST | `/staff/comments/:id/hide` | `requireOwnerGate(moderation)` | `moderation.hideComment`, `moderationAudit.log` |
| 1560 | POST | `/staff/accounts/:id/status` | `requireOwnerGate(moderation)` | `moderation.setAccountStatus`, `moderationAudit.log`, `services.discover.dismissAccountReports` |
| 1577 | GET | `/staff/trust` | `requireTrustAccess(moderation/trust)` | `trust.proofQueue`, `trust.alertsOpen`, `trust.commentReportsOpen`, `engagement.userReportsOpen`, `reviews.reportsOpen` |
| 1582 | GET | `/staff/proofs/history` | `requireTrustAccess(moderation/trust)` | `trust.proofHistory` |
| 1583 | GET | `/staff/proofs/:id/file` | `requireTrustAccess(moderation/trust)` | `trust.viewProof` |
| 1584 | POST | `/staff/proofs/:id/decision` | `requireTrustAccess(moderation/trust)` | `trust.decideProof`, `moderationAudit.log` |
| 1598 | POST | `/staff/badges/revoke` | `requireOwnerModule(trust)` | `trust.revokeBadge`, `moderationAudit.log` |
| 1612 | POST | `/staff/alerts/:id/close` | `requireOwnerGate(moderation)` | `trust.closeAlert` |
| 1613 | POST | `/staff/profiles/:id/images` | `requireOwnerGate(moderation)` | `advertiserProfiles.setImagesHidden` |
| 1614 | POST | `/staff/user-reports/:id/dismiss` | `requireOwnerGate(moderation)` | `engagement.dismissUserReports` |
| 1615 | POST | `/staff/comments/:id/dismiss-reports` | `requireOwnerGate(moderation)` | `trust.dismissCommentReports` |
| 1616 | GET | `/staff/blacklist` | `requireOwnerModule(trust)` | `trust.blacklistList` |
| 1617 | POST | `/staff/blacklist` | `requireOwnerModule(trust)` | `trust.blacklistAdd` |
| 1619 | POST | `/staff/blacklist/:id/remove` | `requireOwnerModule(trust)` | `trust.blacklistRemove` |

| 1237 | GET | `/staff/partners` | `requireOwnerModule(partners)` | `partners.listForStaff` |
| 1238 | POST | `/staff/partners` | `requireOwnerModule(partners)` | `partners.create` |
| 1239 | PUT | `/staff/partners/:id` | `requireOwnerModule(partners)` | `partners.update` |
| 1240 | POST | `/staff/partners/:id/status` | `requireOwnerModule(partners)` | `partners.setStatus` |
| 1241 | POST | `/staff/partners/:id/delete` | `requireOwnerModule(partners)` | `partners.remove` |
| 1242 | POST | `/staff/partner-logo` | `requireOwnerModule(partners)` | `partners.uploadLogo` |

## Mise à jour du 03/12/2026
La délégation Owner `partners` est contrôlée au niveau route pour ces six opérations ; le service conserve le contrôle `contenu.gerer`. Répartition actuelle : 119 gardes explicites et 96 gardes service.



## Addendum TASK-031 — 05/12/2026

| Ligne actuelle | Méthode | Route | Garde explicite | Contrôle de service |
|---:|---|---|---|---|
| 1015 | GET | `/staff/chat-attachments` | `requireOwnerGate(moderation)` | `engagement.reportedAttachments` + permission `moderation.review` + audit de consultation de la file |
| 1019 | GET | `/staff/chat-attachments/:id/file` | `requireOwnerGate(moderation)` | `engagement.staffAttachment` ; état `REPORTED` uniquement ; lecture auditée |
| 1032 | POST | `/staff/chat-attachments/:id/remove` | `requireOwnerGate(moderation)` | `engagement.removeAttachment` ; motif obligatoire ; purge binaire et audit atomiques |
| 1036 | POST | `/staff/chat-attachments/:id/dismiss` | `requireOwnerGate(moderation)` | `engagement.dismissAttachment` ; motif obligatoire ; restauration et audit atomiques |

Les trois routes membre (`POST/GET/POST /me/threads/:id/attachments...`) sont protégées par session et contrôle d'appartenance au fil dans le service ; elles ne sont pas des routes staff.
