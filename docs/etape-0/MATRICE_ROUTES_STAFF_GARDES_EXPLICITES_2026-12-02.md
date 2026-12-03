# Matrice des routes staff avec garde explicite

Date : 2 décembre 2026  
Commit de référence : `4cac64495347b1ec2bb3d01c46a28457a22e5033`  
Source : `server/routes/index.js`

## Objet et limites

Cette extraction recense les 84 déclarations de routes `/staff/*` dont le bloc contient explicitement `requireOwnerGate`, `requireOwnerModule`, `requirePermission` ou `requireStaff`. Les gardes de service supplémentaires ne sont pas toutes représentées dans la colonne garde. La présence d'une garde de route ne prouve pas que le service applique le bon niveau de droit ; les services doivent être vérifiés séparément.

La matrice des 131 déclarations à garde déléguée est dans `MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md`. Les deux documents réunis couvrent l'inventaire du routeur principal, mais ne constituent pas encore une preuve de test HTTP sur chaque route.

## Routes

| Ligne | Méthode | Route | Garde(s) explicite(s) | Appel(s) repéré(s) |
|---:|---|---|---|---|
| 251 | POST | `/staff/accounts/:id/reset-link` | `requireOwnerModule(users)` | `accounts.staffResetLink` |
| 693 | GET | `/staff/featured-requests` | `requireOwnerGate(moderation)` | `featuredRequests.listForStaff` |
| 694 | POST | `/staff/featured-requests/:id/decision` | `requireOwnerGate(moderation)` | `featuredRequests.decide` |
| 708 | GET | `/staff/advertiser-applications/:id/documents/:documentId` | `requireOwnerGate(agencies)` | `advertiserApplications.viewDocument` |
| 712 | GET | `/staff/advertiser-applications` | `requireOwnerGate(agencies)` | `advertiserApplications.listForStaff` |
| 713 | POST | `/staff/advertiser-applications/:id/decide` | `requireOwnerGate(agencies)` | `advertiserApplications.decide` |
| 795 | GET | `/staff/discover/reports` | `requireOwnerModule(moderation)` | `services.discover.reported` |
| 796 | POST | `/staff/discover/:id/hide` | `requireOwnerGate(moderation)` | `services.discover.hide` |
| 797 | POST | `/staff/discover/:id/dismiss` | `requireOwnerGate(moderation)` | `services.discover.dismiss` |
| 803 | POST | `/staff/discover/:id/restore` | `requireOwnerGate(moderation)` | `services.discover.restore` |
| 1021 | GET | `/staff/superadmin-settings` | `requireStaff(requireUser(req)` | `accounts.requireStaff`, `superadminSettings.getAll` |
| 1026 | GET | `/staff/superadmin-settings/:key` | `requireStaff(requireUser(req)` | `accounts.requireStaff`, `superadminSettings.get` |
| 1032 | PUT | `/staff/superadmin-settings/:key` | `requireStaff(staffId, "SUPERADMIN")` | `accounts.requireStaff`, `superadminSettings.set`, `moderationAudit.log` |
| 1068 | GET | `/staff/requests-hub` | `requireStaff(userId, "MODERATOR")` | `services.accounts.requireStaff`, `services.requestsHub.summary` |
| 1084 | GET | `/staff/star-badge-settings` | `requireOwnerGate(trust)` | `starBadge.settings` |
| 1085 | PUT | `/staff/star-badge-settings` | `requireOwnerGate(trust)` | `starBadge.saveSettings` |
| 1086 | GET | `/staff/star-badge-requests` | `requireOwnerGate(trust)` | `starBadge.listForStaff` |
| 1087 | POST | `/staff/star-badge-requests/:id/steps/:step` | `requireOwnerGate(trust)` | `starBadge.completeStep` |
| 1088 | POST | `/staff/star-badge-requests/:id/steps/:step/undo` | `requireOwnerGate(trust)` | `starBadge.undoStep` |
| 1089 | POST | `/staff/star-badge-requests/:id/decision` | `requireOwnerGate(trust)` | `starBadge.decide` |
| 1090 | POST | `/staff/star-badge-requests/:id/revoke` | `requireOwnerGate(trust)` | `starBadge.revoke` |
| 1091 | POST | `/staff/star-badge-sweep` | `requireOwnerGate(trust)` | `starBadge.sweep` |
| 1092 | GET | `/staff/star-badge-requests/:id/documents/:docId` | `requireOwnerGate(trust)` | `starBadge.viewDocument` |
| 1094 | GET | `/staff/premium-requests` | `requireOwnerGate(payments)` | `premiumRequests.listForStaff` |
| 1095 | POST | `/staff/premium-requests/:id/steps/:step` | `requireOwnerGate(payments)` | `premiumRequests.completeStep` |
| 1096 | POST | `/staff/premium-requests/:id/steps/:step/undo` | `requireOwnerGate(payments)` | `premiumRequests.undoStep` |
| 1097 | POST | `/staff/premium-refunds/:id/steps/:step` | `requireOwnerGate(payments)` | `premiumRequests.completeRefundStep` |
| 1098 | POST | `/staff/premium-refunds/:id/steps/:step/undo` | `requireOwnerGate(payments)` | `premiumRequests.undoRefundStep` |
| 1099 | POST | `/staff/premium-requests/:id/decision` | `requireOwnerGate(payments)` | `premiumRequests.decide` |
| 1142 | GET | `/staff/offers` | `requireOwnerGate(payments)` | `payments.adminOffers` |
| 1143 | POST | `/staff/offers/:id` | `requireOwnerGate(payments)` | `payments.setOffer` |
| 1144 | GET | `/staff/payments/reconcile` | `requireOwnerGate(payments)` | `payments.reconcile` |
| 1145 | POST | `/staff/payments/:id/refund` | `requireOwnerGate(payments)` | `payments.markRefunded` |
| 1167 | GET | `/staff/site-footer` | `requirePermission(requireUser(req)` | `accounts.requirePermission`, `siteHeader.getFooter` |
| 1246 | GET | `/staff/moderation-audit.pdf` | `requireStaff(requireUser(req)` | `accounts.requireStaff`, `moderationAudit.list`, `res.send` |
| 1255 | GET | `/staff/queue` | `requireOwnerGate(moderation)` | `moderation.queue` |
| 1257 | GET | `/staff/moderation-audit` | `requireStaff(requireUser(req)` | `accounts.requireStaff`, `moderationAudit.list` |
| 1270 | GET | `/staff/owner/dashboard` | `requireOwnerModule(dashboard)` | `ownerCenter.dashboard` |
| 1273 | GET | `/staff/owner/users` | `requireOwnerModule(users)` | `userCenter.directory` |
| 1274 | GET | `/staff/owner/users/aggregates` | `requireOwnerModule(users)` | `userCenter.aggregates` |
| 1275 | GET | `/staff/owner/users/export.csv` | `requireOwnerModule(users)` | `limiter.hit`, `userCenter.exportCsv`, `res.send` |
| 1284 | GET | `/staff/owner/users/:id/analysis` | `requireOwnerModule(users)` | `userCenter.analysis`, `Promise.all`, `premiumRequests.historyForAccount`, `services.ruleExceptions.listForUser` |
| 1292 | POST | `/staff/owner/users/:id/rule-exceptions` | `requireOwnerGate(users)` | `services.ruleExceptions.grant` |
| 1293 | POST | `/staff/owner/users/:id/premium-unlimited` | `requireOwnerGate(users)` | `services.ruleExceptions.setPremiumUnlimited` |
| 1294 | POST | `/staff/rule-exceptions/:id/revoke` | `requireOwnerGate(users)` | `services.ruleExceptions.revoke` |
| 1297 | GET | `/staff/rules` | `requireStaff(requireUser(req)` | `accounts.requireStaff`, `services.ruleExceptions.official`, `Object.entries` |
| 1336 | GET | `/staff/owner/activity` | `requireOwnerModule(activity)` | `ownerCenter.feed` |
| 1411 | GET | `/staff/owner/observatory` | `requireOwnerModule(observatory)` | `observatory.report` |
| 1412 | GET | `/staff/owner/overview` | `requireOwnerModule(overview)` | `stats.ownerOverview` |
| 1413 | GET | `/staff/owner/crm` | `requireOwnerModule(crm)` | `stats.crmOverview` |
| 1414 | GET | `/staff/owner/report.pdf` | `requireOwnerModule(report.pdf)` | `stats.reportPdf`, `res.send` |
| 1420 | GET | `/staff/owner/premium-funnel` | `requireOwnerModule(premium-funnel)` | `stats.premiumFunnel` |
| 1421 | GET | `/staff/owner/regions` | `requireOwnerModule(regions)` | `stats.regionsOverview` |
| 1427 | GET | `/staff/owner/subscriptions` | `requireOwnerModule(subscriptions)` | `stats.subscriptionsOverview` |
| 1430 | GET | `/staff/owner/report` | `requireOwnerModule(report)` | `stats.fullReport` |
| 1446 | GET | `/staff/owner/pipeline` | `requireOwnerModule(pipeline)` | `stats.crmPipeline` |
| 1447 | POST | `/staff/owner/pipeline` | `requireOwnerModule(pipeline)` | `stats.createPipelineItem` |
| 1448 | POST | `/staff/owner/pipeline/:id/stage` | `requireOwnerModule(pipeline)` | `stats.updatePipelineStage` |
| 1455 | GET | `/staff/owner/trends` | `requireOwnerModule(trends)` | `stats.trends` |
| 1456 | GET | `/staff/owner/charts` | `requireOwnerModule(charts)` | `stats.chartData` |
| 1475 | GET | `/staff/owner/complaints` | `requireOwnerModule(complaints)` | `stats.complaintsOverview` |
| 1485 | GET | `/staff/owner/marketing` | `requireOwnerModule(marketing)` | `stats.marketingOverview` |
| 1486 | POST | `/staff/owner/campaigns` | `requireOwnerModule(campaigns)` | `stats.createCampaign` |
| 1487 | GET | `/staff/owner/monitoring` | `requireOwnerModule(monitoring)` | `stats.advancedMonitoring` |
| 1488 | GET | `/staff/owner/health` | `requireOwnerModule(health)` | `stats.health` |
| 1489 | GET | `/staff/owner/agencies` | `requireOwnerModule(agencies)` | `stats.agenciesOverview` |
| 946 | GET | `/staff/alerts` | `requireOwnerModule(alerts)` | `services.alerts.listAll` |
| 947 | POST | `/staff/alerts/:id/suspend` | `requireOwnerModule(alerts)` | `services.alerts.suspend` |
| 948 | GET | `/staff/boost-plans` | `requireOwnerModule(alerts)` | `services.alerts.plans` |
| 1496 | GET | `/staff/stats/overview` | `requireOwnerModule(report)` | `stats.overview` |
| 1500 | GET | `/staff/stats/rankings` | `requireOwnerModule(report)` | `stats.rankings` |
| 1504 | GET | `/staff/stats/advertisers/:id` | `requireOwnerModule(report)` | `stats.advertiserSheet` |
| 1508 | GET | `/staff/stats/compare` | `requireOwnerModule(report)` | `stats.compareAdvertisers` |
| 1518 | GET | `/staff/accounts` | `requireOwnerModule(users)` | `moderation.listAccounts` |
| 1533 | POST | `/staff/listings/:id/decision` | `requireOwnerGate(moderation)` | `moderation.decide`, `moderationAudit.log`, `action.toLowerCase` |
| 1541 | POST | `/staff/listings/:id/feature` | `requireOwnerGate(moderation)` | `moderation.setFeatured`, `moderationAudit.log` |
| 1548 | POST | `/staff/reports/:id/dismiss` | `requireOwnerGate(moderation)` | `moderation.dismissReport`, `moderationAudit.log` |
| 1548 | POST | `/staff/accounts/:id/status` | `requireOwnerGate(moderation)` | `moderation.setAccountStatus`, `moderationAudit.log`, `services.discover.dismissAccountReports` |
| 1583 | GET | `/staff/proofs/history` | `requireOwnerGate(trust)` | `trust.proofHistory` |
| 1584 | GET | `/staff/proofs/:id/file` | `requireOwnerGate(trust)` | `trust.viewProof` |
| 1585 | POST | `/staff/proofs/:id/decision` | `requireOwnerGate(trust)` | `trust.decideProof`, `moderationAudit.log` |
| 1617 | GET | `/staff/blacklist` | `requireOwnerModule(trust)` | `trust.blacklistList` |
| 1618 | POST | `/staff/blacklist` | `requireOwnerModule(trust)` | `trust.blacklistAdd` |
| 1620 | POST | `/staff/blacklist/:id/remove` | `requireOwnerModule(trust)` | `trust.blacklistRemove` |

## Points de contrôle

- `requireOwnerGate` permet au MODERATOR de passer le contrôle de module pour les opérations historiques de modération ; le service vérifie ensuite la permission métier.
- `requireOwnerModule` autorise SUPERADMIN, ADMIN avec module délégué et, pour le module `moderation`, MODERATOR. La matrice Owner Center indique pourtant que les modérateurs n'ont pas accès au shell Owner Center : incohérence documentée dans le rapport.
- Les services `ownerCenter` restent Superadmin-only et `owner.stats` est SUPER_ONLY/NON_DELEGABLE ; plusieurs routes marquées délégables ne fonctionnent donc pas pour ADMIN malgré une délégation.
- `GET /staff/accounts` expose le répertoire (nom, téléphone, rang, état) : `requireOwnerModule(users)` et `moderation.listAccounts` impose `requireStaff(ADMIN)`. Seul ADMIN avec délégation `users` ou SUPERADMIN peut consulter ; MODERATOR est refusé avant lecture.
- `POST /staff/accounts/:id/status` reste dans le module `moderation` avec `moderation.restrict` et `assertCanSanction`. MODERATOR peut restreindre un rang inférieur ; ADMIN doit avoir la délégation `moderation` ; SUPERADMIN conserve l'accès global.
- Les routes de sauvegarde, réglages globaux, journal de sécurité et délégations doivent rester Superadmin-only.
- Les contrôles d'accès doivent être validés par tests HTTP avec USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation, SUPERADMIN, compte restreint/banni et MFA.

Aucun code applicatif ni test n'a été exécuté pour produire cette extraction ; aucun accès à la production.


## Mise à jour 03/12/2026 — statistiques API
- Les quatre routes GET `/staff/stats/overview`, `/rankings`, `/advertisers/:id` et `/compare` exigent maintenant `requireOwnerModule(report)` en plus de `analytics.read` au service. L'interface `public/js/owner/main.js` associe la vue `stats` au module `report` ; un ADMIN sans délégation ne peut donc plus contourner le masquage UI en appelant directement ces API.
- `POST /staff/stats/weights` conserve `owner.stats`, permission SUPERADMIN-only et non délégable.


## Mise à jour 03/12/2026 — module Alertes programmées
- `GET /staff/alerts`, `POST /staff/alerts/:id/suspend` et `GET /staff/boost-plans` exigent maintenant le module dédié `alerts`. Il est distinct de `moderation` : un MODERATOR ne voit plus la page Alertes programmées ; un ADMIN doit recevoir `alerts` dans ses délégations.
- `PUT /staff/boost-plans/:id` reste protégé par `requireStaff(SUPERADMIN)` dans le service ; l'édition des formules globales n'est pas délégable.
