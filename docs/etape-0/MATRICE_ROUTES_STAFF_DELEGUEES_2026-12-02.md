# Matrice de correspondance — routes staff avec garde déléguée

Date : 2 décembre 2026  
Commit de référence : `ebe08fc0c7a33fdfd73967e3212929a728194699`  
Source : `server/routes/index.js`

## Objet et limites

Cette matrice recense les 138 déclarations de routes `/staff/*` qui vérifient la session dans la route (`requireUser`) et confient ensuite l'autorisation métier au(x) service(s) appelé(s). Les gardes Owner, `requireStaff` ou `requirePermission` directement présents dans le bloc ont été classés séparément dans `CARTOGRAPHIE_ROUTES_STAFF_ACTUALISEE_2026-12-02.md`.

La colonne « service(s) appelé(s) » est une extraction statique des appels visibles dans le bloc de route. Elle ne prouve pas à elle seule que le service protège correctement toutes ses branches ; les services sensibles ont été examinés par lecture ciblée et la couverture de tests HTTP reste partielle.

## Routes et services

| Ligne | Méthode | Route | Service(s) appelé(s) |
|---:|---|---|---|
| 571 | GET | `/staff/listings/:id/geo` | `geo.getForStaff` |
| 715 | POST | `/staff/premium/:id` | `advertiserCenter.grantPremium` |
| 875 | POST | `/staff/reviews/:id/hide` | `reviews.hide` |
| 876 | POST | `/staff/reviews/:id/dismiss-reports` | `reviews.dismissReports` |
| 946 | GET | `/staff/alerts` | `services.alerts.listAll` |
| 947 | POST | `/staff/alerts/:id/suspend` | `services.alerts.suspend` |
| 948 | GET | `/staff/boost-plans` | `services.alerts.plans` |
| 949 | PUT | `/staff/boost-plans/:id` | `services.alerts.savePlan` |
| 1168 | PUT | `/staff/site-footer` | `siteHeader.saveFooter` |
| 1175 | GET | `/staff/home-forms` | `homeForms.list`, `homeForms.count` |
| 1176 | POST | `/staff/home-forms/:id/handle` | `homeForms.handle` |
| 1177 | DELETE | `/staff/home-forms/:id` | `homeForms.remove` |
| 1179 | GET | `/staff/home-layout` | `siteHeader.getLayoutForStaff` |
| 1180 | POST | `/staff/home-block-image` | `siteHeader.uploadBlockImage` |
| 1181 | GET | `/staff/home-layout-preview` | `siteHeader.previewLayout` |
| 1182 | PUT | `/staff/home-layout/draft` | `siteHeader.saveLayoutDraft` |
| 1183 | DELETE | `/staff/home-layout/draft` | `siteHeader.discardLayoutDraft` |
| 1184 | PUT | `/staff/home-layout` | `siteHeader.saveLayout` |
| 1185 | GET | `/staff/site-header` | `siteHeader.getForStaff` |
| 1186 | PUT | `/staff/site-header` | `siteHeader.save` |
| 1187 | POST | `/staff/site-header/logo` | `siteHeader.uploadLogo` |
| 1190 | PUT | `/staff/homepage-settings` | `homepageSettings.save` |
| 1191 | POST | `/staff/homepage-image` | `homepageSettings.uploadImage` |
| 1198 | GET | `/staff/owner/access` | `services.ownerDelegations.accessFor` |
| 1202 | GET | `/staff/owner/delegations` | `services.ownerDelegations.list` |
| 1205 | POST | `/staff/owner/delegations` | `services.ownerDelegations.grant` |
| 1209 | POST | `/staff/owner/delegations/revoke` | `services.ownerDelegations.revoke` |
| 1215 | GET | `/staff/permissions` | `services.permissionGrants.list` |
| 1219 | POST | `/staff/permissions/grant` | `services.permissionGrants.grant` |
| 1223 | POST | `/staff/permissions/revoke` | `services.permissionGrants.revoke` |
| 1228 | GET | `/staff/owner/places` | `places.listForOwner` |
| 1229 | POST | `/staff/owner/zones` | `places.createZone` |
| 1230 | POST | `/staff/owner/zones/bulk` | `places.createZones` |
| 1231 | PUT | `/staff/owner/zones/:id` | `places.updateZone` |
| 1232 | POST | `/staff/owner/zones/:id/active` | `places.setZoneActive` |
| 1233 | POST | `/staff/owner/zones/:id/delete` | `places.removeZone` |
| 1234 | POST | `/staff/owner/countries` | `places.createCountry` |
| 1235 | PUT | `/staff/owner/countries/:code` | `places.updateCountry` |
| 1236 | POST | `/staff/owner/countries/:code/active` | `places.setCountryActive` |
| 1237 | POST | `/staff/owner/countries/:code/delete` | `places.removeCountry` |
| 1239 | GET | `/staff/partners` | `partners.listForStaff` |
| 1240 | POST | `/staff/partners` | `partners.create` |
| 1241 | PUT | `/staff/partners/:id` | `partners.update` |
| 1242 | POST | `/staff/partners/:id/status` | `partners.setStatus` |
| 1243 | POST | `/staff/partners/:id/delete` | `partners.remove` |
| 1244 | POST | `/staff/partner-logo` | `partners.uploadLogo` |
| 1298 | PUT | `/staff/rules` | `services.ruleExceptions.saveOfficial` |
| 1303 | GET | `/staff/owner/activity/catalog` | `ownerCenter.catalog` |
| 1304 | GET | `/staff/owner/activity/summary` | `ownerCenter.summary` |
| 1305 | GET | `/staff/owner/activity/connections` | `ownerCenter.connections` |
| 1307 | GET | `/staff/owner/activity/connections.${format}` | `ownerCenter.exportConnections` |
| 1317 | GET | `/staff/owner/activity/trace` | `ownerCenter.trace` |
| 1318 | GET | `/staff/owner/activity/export.pdf` | `ownerCenter.exportPdf` |
| 1327 | GET | `/staff/owner/activity/export.csv` | `ownerCenter.exportCsv` |
| 1337 | GET | `/staff/owner/security-log` | `ownerCenter.securityLogStatus` |
| 1338 | PUT | `/staff/owner/security-log` | `ownerCenter.setSecurityLog` |
| 1341 | GET | `/staff/economy/monetization` | `services.monetization.overview` |
| 1342 | PUT | `/staff/economy/monetization/global` | `services.monetization.setGlobal` |
| 1343 | PUT | `/staff/economy/monetization/modules/:code` | `services.monetization.setModule` |
| 1344 | PUT | `/staff/economy/monetization/modules/:code/categories/:category` | `services.monetization.setCategory` |
| 1346 | PUT | `/staff/economy/monetization/modules/:code/countries/:country` | `services.monetization.setCountry` |
| 1348 | POST | `/staff/economy/monetization/simulate` | `services.monetization.simulate` |
| 1350 | GET | `/staff/economy/products` | `services.monetization.products` |
| 1351 | PUT | `/staff/economy/products` | `services.monetization.saveProduct` |
| 1352 | PUT | `/staff/economy/products/:code/active` | `services.monetization.setProductActive` |
| 1379 | GET | `/staff/economy/agency-plans` | `services.agencySubscriptions.adminPlans` |
| 1380 | PUT | `/staff/economy/agency-plans/:code` | `services.agencySubscriptions.updatePlan` |
| 1381 | POST | `/staff/economy/agency-subscriptions/:id/cancel` | `services.agencySubscriptions.cancel` |
| 1393 | GET | `/staff/economy/referral` | `services.referrals.adminOverview` |
| 1394 | PUT | `/staff/economy/referral/settings` | `services.referrals.saveSettings` |
| 1395 | PUT | `/staff/economy/referral/rates` | `services.referrals.saveRate` |
| 1397 | POST | `/staff/economy/referral/partners/:id/decision` | `services.referrals.decidePartner` |
| 1399 | GET | `/staff/economy/referral/journal` | `services.referralJournal.status` |
| 1400 | PUT | `/staff/economy/referral/journal` | `services.referralJournal.setEnabled` |
| 1401 | POST | `/staff/economy/referral/commissions/:id/decision` | `services.referrals.decideCommission` |
| 1402 | POST | `/staff/economy/referral/disputes/:id/decision` | `services.referrals.decideDispute` |
| 1405 | GET | `/staff/economy/orders` | `services.orders.adminList` |
| 1406 | GET | `/staff/economy/orders/:id` | `services.orders.adminDetail` |
| 1407 | POST | `/staff/economy/orders/:id/reject-refund` | `services.orders.rejectRefund` |
| 1409 | GET | `/staff/owner/activations` | `services.activations.overview` |
| 1410 | PUT | `/staff/owner/activations/:key` | `services.activations.set` |
| 1422 | GET | `/staff/owner/offers` | `stats.manageOffers` |
| 1423 | POST | `/staff/owner/offers` | `stats.manageOffers` |
| 1424 | POST | `/staff/owner/offers/toggle` | `stats.manageOffers` |
| 1425 | GET | `/staff/owner/restores` | `stats.listRestores` |
| 1426 | POST | `/staff/owner/restores` | `stats.logRestore` |
| 1428 | POST | `/staff/owner/ai/write` | `stats.aiWriteAssist` |
| 1429 | GET | `/staff/owner/ai` | `stats.aiAssist` |
| 1431 | GET | `/staff/owner/logo` | `stats.getLogo` |
| 1432 | PUT | `/staff/owner/logo` | `stats.saveLogo` |
| 1433 | GET | `/staff/owner/newsletters` | `stats.listNewsletters` |
| 1434 | POST | `/staff/owner/newsletters` | `stats.createNewsletter` |
| 1435 | POST | `/staff/owner/newsletters/:id/send` | `stats.sendNewsletter` |
| 1436 | GET | `/staff/owner/legal` | `stats.getLegalPages` |
| 1437 | PUT | `/staff/owner/legal` | `stats.saveLegalPages` |
| 1440 | GET | `/staff/owner/seo` | `stats.getSeoSettings` |
| 1441 | PUT | `/staff/owner/seo` | `stats.saveSeoSettings` |
| 1442 | POST | `/staff/owner/broadcast` | `stats.broadcastNotification` |
| 1449 | GET | `/staff/owner/languages` | `stats.getLanguages` |
| 1450 | POST | `/staff/owner/languages/toggle` | `stats.toggleLanguage` |
| 1451 | GET | `/staff/owner/redirects` | `stats.getRedirects` |
| 1452 | POST | `/staff/owner/redirects` | `stats.createRedirect` |
| 1453 | GET | `/staff/owner/categories` | `stats.getCategories` |
| 1454 | POST | `/staff/owner/categories/toggle` | `stats.toggleCategory` |
| 1457 | POST | `/staff/owner/visits/:id/status` | `stats.updateVisitStatus` |
| 1467 | GET | `/staff/owner/complaints/:id` | `stats.getComplaint` |
| 1468 | POST | `/staff/owner/complaints/:id/assign` | `stats.assignComplaint` |
| 1469 | POST | `/staff/owner/complaints/:id/comment` | `stats.addComplaintComment` |
| 1470 | POST | `/staff/owner/complaints/:id/close` | `stats.closeComplaint` |
| 1471 | POST | `/staff/owner/complaints/:id/resolve` | `stats.resolveComplaint` |
| 1472 | GET | `/staff/owner/incidents` | `stats.listIncidents` |
| 1473 | POST | `/staff/owner/incidents` | `stats.createIncident` |
| 1474 | POST | `/staff/owner/incidents/:id/resolve` | `stats.resolveIncident` |
| 1476 | POST | `/staff/owner/backup/auto` | `stats.autoBackupNow` |
| 1477 | POST | `/staff/owner/incidents/check` | `stats.autoCheckIncidentsNow` |
| 1478 | GET | `/staff/owner/backups` | `stats.listBackups` |
| 1479 | POST | `/staff/owner/backups/:id/verify` | `stats.verifyBackup` |
| 1480 | POST | `/staff/owner/backups` | `stats.logBackup` |
| 1481 | GET | `/staff/owner/settings` | `stats.getSettings` |
| 1482 | PUT | `/staff/owner/settings` | `stats.saveSettings` |
| 1483 | PUT | `/staff/owner/campaigns/:id` | `stats.updateCampaign` |
| 1484 | POST | `/staff/owner/campaigns/:id/status` | `stats.setCampaignStatus` |
| 1490 | GET | `/staff/owner/listings.csv` | `stats.listingsReportCsv` |
| 1496 | GET | `/staff/owner/listings.pdf` | `stats.listingsReportPdf` |
| 1503 | GET | `/staff/owner/export.csv` | `stats.ownerExportCsv` |
| 1509 | GET | `/staff/stats/overview` | `stats.overview` |
| 1513 | GET | `/staff/stats/rankings` | `stats.rankings` |
| 1517 | GET | `/staff/stats/advertisers/:id` | `stats.advertiserSheet` |
| 1521 | GET | `/staff/stats/compare` | `stats.compareAdvertisers` |
| 1525 | POST | `/staff/stats/weights` | `stats.setWeights` |
| 1554 | POST | `/staff/comments/:id/hide` | `moderation.hideComment`, `moderationAudit.log` |
| 1570 | POST | `/staff/accounts/:id/role` | `moderation.setStaffRole`, `moderationAudit.log` |
| 1578 | GET | `/staff/trust` | `trust.proofQueue`, `trust.alertsOpen`, `trust.commentReportsOpen`, `engagement.userReportsOpen`, `reviews.reportsOpen` |
| 1599 | POST | `/staff/badges/revoke` | `trust.revokeBadge`, `moderationAudit.log` |
| 1613 | POST | `/staff/alerts/:id/close` | `trust.closeAlert` |
| 1614 | POST | `/staff/profiles/:id/images` | `advertiserProfiles.setImagesHidden` |
| 1615 | POST | `/staff/user-reports/:id/dismiss` | `engagement.dismissUserReports` |
| 1616 | POST | `/staff/comments/:id/dismiss-reports` | `trust.dismissCommentReports` |

## Écarts déjà identifiés

- `GET /staff/accounts` et `POST /staff/accounts/:id/status` ne figurent pas dans cette table car leur route utilise `requireOwnerModule("users")`. Elles sont analysées séparément : la matrice des droits et les permissions de service accordent des capacités de modération au MODERATOR, mais cette garde Owner bloque ce rôle avant l'appel métier.
- `GET /staff/trust` appelle plusieurs services de file de modération ; les gardes sont dans `trust`, `engagement` et `reviews`.
- Les exports de l'Owner Center appliquent une limite de débit puis appellent le service `ownerCenter`; l'absence d'une garde visible dans la route n'est donc pas assimilée à une absence de garde métier.

## Étapes de validation encore nécessaires

1. Pour chaque ligne, vérifier la garde au début de chaque méthode du service et les éventuelles branches qui écrivent des données.
2. Ajouter ou compléter les tests HTTP négatifs USER / MODERATOR / ADMIN sans délégation / ADMIN avec délégation / SUPERADMIN.
3. Vérifier les comptes bannis ou restreints et la porte MFA.
4. Comparer la matrice aux droits attendus dans `docs/etape-1/MATRICE_DROITS.md` et aux permissions du code.
5. Ne pas déclarer la matrice validée avant exécution des tests et revue de chaque ligne.

Aucun code applicatif, aucune migration et aucune donnée de production n'ont été modifiés ou consultés pour produire cette extraction.
