# Matrice de correspondance — routes staff avec garde déléguée

Date : 2 décembre 2026  
Commit de référence : `ebe08fc0c7a33fdfd73967e3212929a728194699`  
Source : `server/routes/index.js`

## Objet et limites

Cette matrice recense les 96 déclarations de routes `/staff/*` qui vérifient la session dans la route (`requireUser`) et confient ensuite l'autorisation métier au(x) service(s) appelé(s). Les gardes Owner, `requireStaff` ou `requirePermission` directement présents dans le bloc ont été classés séparément dans `CARTOGRAPHIE_ROUTES_STAFF_ACTUALISEE_2026-12-02.md`.

> Mise à jour 03/12/2026 : la déclaration POST /staff/stats/weights a été déplacée vers la matrice des gardes explicites car la route appelle maintenant accounts.requirePermission(userId, owner.stats). Répartition après ajout de la garde Owner partners : 119 explicites / 96 contrôles au service.

La colonne « service(s) appelé(s) » est une extraction statique des appels visibles dans le bloc de route. Elle ne prouve pas à elle seule que le service protège correctement toutes ses branches ; les services sensibles ont été examinés par lecture ciblée et la couverture de tests HTTP reste partielle.

## Routes et services

| Ligne | Méthode | Route | Service(s) appelé(s) |
|---:|---|---|---|
| 583 | GET | `/staff/listings/:id/geo` | `geo.getForStaff` |
| 726 | POST | `/staff/premium/:id` | `advertiserCenter.grantPremium` |
| 886 | POST | `/staff/reviews/:id/hide` | `reviews.hide` |
| 887 | POST | `/staff/reviews/:id/dismiss-reports` | `reviews.dismissReports` |
| 960 | PUT | `/staff/boost-plans/:id` | `services.alerts.savePlan` |
| 1166 | PUT | `/staff/site-footer` | `siteHeader.saveFooter` |
| 1173 | GET | `/staff/home-forms` | `homeForms.list`, `homeForms.count` |
| 1174 | POST | `/staff/home-forms/:id/handle` | `homeForms.handle` |
| 1175 | DELETE | `/staff/home-forms/:id` | `homeForms.remove` |
| 1177 | GET | `/staff/home-layout` | `siteHeader.getLayoutForStaff` |
| 1178 | POST | `/staff/home-block-image` | `siteHeader.uploadBlockImage` |
| 1179 | GET | `/staff/home-layout-preview` | `siteHeader.previewLayout` |
| 1180 | PUT | `/staff/home-layout/draft` | `siteHeader.saveLayoutDraft` |
| 1181 | DELETE | `/staff/home-layout/draft` | `siteHeader.discardLayoutDraft` |
| 1182 | PUT | `/staff/home-layout` | `siteHeader.saveLayout` |
| 1183 | GET | `/staff/site-header` | `siteHeader.getForStaff` |
| 1184 | PUT | `/staff/site-header` | `siteHeader.save` |
| 1185 | POST | `/staff/site-header/logo` | `siteHeader.uploadLogo` |
| 1188 | PUT | `/staff/homepage-settings` | `homepageSettings.save` |
| 1189 | POST | `/staff/homepage-image` | `homepageSettings.uploadImage` |
| 1196 | GET | `/staff/owner/access` | `services.ownerDelegations.accessFor` |
| 1200 | GET | `/staff/owner/delegations` | `services.ownerDelegations.list` |
| 1203 | POST | `/staff/owner/delegations` | `services.ownerDelegations.grant` |
| 1207 | POST | `/staff/owner/delegations/revoke` | `services.ownerDelegations.revoke` |
| 1213 | GET | `/staff/permissions` | `services.permissionGrants.list` |
| 1217 | POST | `/staff/permissions/grant` | `services.permissionGrants.grant` |
| 1221 | POST | `/staff/permissions/revoke` | `services.permissionGrants.revoke` |
| 1226 | GET | `/staff/owner/places` | `places.listForOwner` |
| 1227 | POST | `/staff/owner/zones` | `places.createZone` |
| 1228 | POST | `/staff/owner/zones/bulk` | `places.createZones` |
| 1229 | PUT | `/staff/owner/zones/:id` | `places.updateZone` |
| 1230 | POST | `/staff/owner/zones/:id/active` | `places.setZoneActive` |
| 1231 | POST | `/staff/owner/zones/:id/delete` | `places.removeZone` |
| 1232 | POST | `/staff/owner/countries` | `places.createCountry` |
| 1233 | PUT | `/staff/owner/countries/:code` | `places.updateCountry` |
| 1234 | POST | `/staff/owner/countries/:code/active` | `places.setCountryActive` |
| 1235 | POST | `/staff/owner/countries/:code/delete` | `places.removeCountry` |
| 1296 | PUT | `/staff/rules` | `services.ruleExceptions.saveOfficial` |
| 1335 | GET | `/staff/owner/security-log` | `ownerCenter.securityLogStatus` |
| 1336 | PUT | `/staff/owner/security-log` | `ownerCenter.setSecurityLog` |
| 1339 | GET | `/staff/economy/monetization` | `services.monetization.overview` |
| 1340 | PUT | `/staff/economy/monetization/global` | `services.monetization.setGlobal` |
| 1341 | PUT | `/staff/economy/monetization/modules/:code` | `services.monetization.setModule` |
| 1342 | PUT | `/staff/economy/monetization/modules/:code/categories/:category` | `services.monetization.setCategory` |
| 1344 | PUT | `/staff/economy/monetization/modules/:code/countries/:country` | `services.monetization.setCountry` |
| 1346 | POST | `/staff/economy/monetization/simulate` | `services.monetization.simulate` |
| 1348 | GET | `/staff/economy/products` | `services.monetization.products` |
| 1349 | PUT | `/staff/economy/products` | `services.monetization.saveProduct` |
| 1350 | PUT | `/staff/economy/products/:code/active` | `services.monetization.setProductActive` |
| 1377 | GET | `/staff/economy/agency-plans` | `services.agencySubscriptions.adminPlans` |
| 1378 | PUT | `/staff/economy/agency-plans/:code` | `services.agencySubscriptions.updatePlan` |
| 1379 | POST | `/staff/economy/agency-subscriptions/:id/cancel` | `services.agencySubscriptions.cancel` |
| 1391 | GET | `/staff/economy/referral` | `services.referrals.adminOverview` |
| 1392 | PUT | `/staff/economy/referral/settings` | `services.referrals.saveSettings` |
| 1393 | PUT | `/staff/economy/referral/rates` | `services.referrals.saveRate` |
| 1395 | POST | `/staff/economy/referral/partners/:id/decision` | `services.referrals.decidePartner` |
| 1397 | GET | `/staff/economy/referral/journal` | `services.referralJournal.status` |
| 1398 | PUT | `/staff/economy/referral/journal` | `services.referralJournal.setEnabled` |
| 1399 | POST | `/staff/economy/referral/commissions/:id/decision` | `services.referrals.decideCommission` |
| 1400 | POST | `/staff/economy/referral/disputes/:id/decision` | `services.referrals.decideDispute` |
| 1403 | GET | `/staff/economy/orders` | `services.orders.adminList` |
| 1404 | GET | `/staff/economy/orders/:id` | `services.orders.adminDetail` |
| 1405 | POST | `/staff/economy/orders/:id/reject-refund` | `services.orders.rejectRefund` |
| 1407 | GET | `/staff/owner/activations` | `services.activations.overview` |
| 1408 | PUT | `/staff/owner/activations/:key` | `services.activations.set` |
| 1421 | GET | `/staff/owner/offers` | `stats.manageOffers` |
| 1422 | POST | `/staff/owner/offers` | `stats.manageOffers` |
| 1423 | POST | `/staff/owner/offers/toggle` | `stats.manageOffers` |
| 1424 | GET | `/staff/owner/restores` | `stats.listRestores` |
| 1425 | POST | `/staff/owner/restores` | `stats.logRestore` |
| 1427 | POST | `/staff/owner/ai/write` | `stats.aiWriteAssist` |
| 1428 | GET | `/staff/owner/ai` | `stats.aiAssist` |
| 1430 | GET | `/staff/owner/logo` | `stats.getLogo` |
| 1431 | PUT | `/staff/owner/logo` | `stats.saveLogo` |
| 1432 | GET | `/staff/owner/newsletters` | `stats.listNewsletters` |
| 1433 | POST | `/staff/owner/newsletters` | `stats.createNewsletter` |
| 1434 | POST | `/staff/owner/newsletters/:id/send` | `stats.sendNewsletter` |
| 1435 | GET | `/staff/owner/legal` | `stats.getLegalPages` |
| 1436 | PUT | `/staff/owner/legal` | `stats.saveLegalPages` |
| 1439 | GET | `/staff/owner/seo` | `stats.getSeoSettings` |
| 1440 | PUT | `/staff/owner/seo` | `stats.saveSeoSettings` |
| 1441 | POST | `/staff/owner/broadcast` | `stats.broadcastNotification` |
| 1448 | GET | `/staff/owner/languages` | `stats.getLanguages` |
| 1449 | POST | `/staff/owner/languages/toggle` | `stats.toggleLanguage` |
| 1450 | GET | `/staff/owner/redirects` | `stats.getRedirects` |
| 1451 | POST | `/staff/owner/redirects` | `stats.createRedirect` |
| 1452 | GET | `/staff/owner/categories` | `stats.getCategories` |
| 1453 | POST | `/staff/owner/categories/toggle` | `stats.toggleCategory` |
| 1475 | POST | `/staff/owner/backup/auto` | `stats.autoBackupNow` |
| 1476 | POST | `/staff/owner/incidents/check` | `stats.autoCheckIncidentsNow` |
| 1477 | GET | `/staff/owner/backups` | `stats.listBackups` |
| 1478 | POST | `/staff/owner/backups/:id/verify` | `stats.verifyBackup` |
| 1479 | POST | `/staff/owner/backups` | `stats.logBackup` |
| 1480 | GET | `/staff/owner/settings` | `stats.getSettings` |
| 1481 | PUT | `/staff/owner/settings` | `stats.saveSettings` |
| 1569 | POST | `/staff/accounts/:id/role` | `moderation.setStaffRole`, `moderationAudit.log` |

## Écarts déjà identifiés

- `GET /staff/accounts`, `POST /staff/accounts/:id/status` et les routes dont le module est contrôlé explicitement sont décrites dans la matrice des gardes explicites.
- `GET /staff/trust` est désormais classée dans les gardes explicites : `requireTrustAccess` permet au MODERATOR d'accéder aux pièces personnelles via moderation et exige le module trust pour ADMIN ; les services filtrent les dossiers Agence par `trust.agency_badge`.
- Les exports de l'Owner Center appliquent une limite de débit puis appellent le service `ownerCenter`; l'absence d'une garde visible dans la route n'est donc pas assimilée à une absence de garde métier.

## Étapes de validation encore nécessaires

1. Pour chaque ligne, vérifier la garde au début de chaque méthode du service et les éventuelles branches qui écrivent des données.
2. Ajouter ou compléter les tests HTTP négatifs USER / MODERATOR / ADMIN sans délégation / ADMIN avec délégation / SUPERADMIN.
3. Vérifier les comptes bannis ou restreints et la porte MFA.
4. Comparer la matrice aux droits attendus dans `docs/etape-1/MATRICE_DROITS.md` et aux permissions du code.
5. Ne pas déclarer la matrice validée avant exécution des tests et revue de chaque ligne.

Aucun code applicatif, aucune migration et aucune donnée de production n'ont été modifiés ou consultés pour produire cette extraction.


## Mise à jour du 03/12/2026
Les six routes de gestion des partenaires ne figurent plus dans cette matrice : elles vérifient désormais la délégation Owner `partners` directement dans le routeur, puis la permission `contenu.gerer` dans le service. La matrice actuelle comprend donc 96 déclarations à garde service ; voir la matrice des gardes explicites pour les six routes partenaires.


## Mise à jour du 03/12/2026 — revue ciblée du lot 2

Les lignes ci-dessus ont été confrontées aux services et à leurs gardes :

- `GET /staff/listings/:id/geo` → `geo.getForStaff` exige `requireStaff` au niveau service ; lecture réservée au personnel, sans mutation par cette méthode.
- `POST /staff/premium/:id` → `advertiserCenter.grantPremium` exige `requireStaff(SUPERADMIN)` et regroupe la mise à jour Premium et son audit dans une transaction.
- `POST /staff/reviews/:id/hide` et `POST /staff/reviews/:id/dismiss-reports` → permission `moderation.review` au service. Correction lot 2 : opérations et audit atomiques ; `dismissReports` verrouille l'avis et renvoie 404 si absent. Tests dans `test/reviews-moderation-atomic.test.js`.
- `PUT /staff/boost-plans/:id` → `alerts.savePlan` exige `requireStaff(SUPERADMIN)` ; journalisation d'audit best-effort.
- Routes site header, footer, homepage layout, home forms et homepage settings → les méthodes de lecture/écriture staff examinées exigent `contenu.gerer` dans les services.
- Routes Owner delegations et permission grants → méthodes sensibles vérifient respectivement `SUPERADMIN` et `permissions.grant`.
- `PUT /staff/rules` → `ruleExceptions.saveOfficial` exige `SUPERADMIN`.

Cette revue ciblée ne clôt pas les 96 déclarations : les autres lignes, les combinaisons de rôles et la couverture HTTP exhaustive restent à vérifier.


## Mise à jour du 04/12/2026 — revue initiale des gardes de services (lot 5)

Revue de lecture complémentaire effectuée sur les services suivants : `activations`, `monetization`, `agency-subscriptions`, `orders`, `referral`, `referral-journal`, `owner-center` et `stats`.

- `activations.overview` et `activations.set` exigent `requireStaff(SUPERADMIN)`. Les écritures déléguées conservent l'identité de l'acteur lorsqu'elles appellent les services de paramètres, règles, badge et journal de sécurité.
- Les méthodes Owner de `monetization` vérifient `economie.modules`, `economie.produits` ou `economie.tarifs` selon l'opération. La modification d'un prix déclenche un contrôle distinct `economie.tarifs`.
- `agency-subscriptions.adminPlans` et `updatePlan` vérifient `economie.produits` ; `cancel` vérifie `economie.remboursements`.
- `orders.adminList` et `adminDetail` vérifient `economie.paiements` ; `rejectRefund` vérifie `economie.remboursements`. Les opérations client restent limitées à la commande du compte appelant via `ownOrder`.
- Les méthodes d'administration `referral` vérifient les permissions dédiées : `economie.partenaires`, `economie.tarifs` et `economie.commissions`. Le journal des commissions vérifie également `economie.commissions`.
- Les méthodes sensibles de `owner-center` utilisent `audit.read`, `analytics.read` ou la garde SUPERADMIN pour le journal de sécurité. L'export des connexions réutilise la méthode `connections`, qui impose elle-même la permission `audit.read`.
- Les méthodes Owner de `stats` examinées imposent `owner.stats`, `analytics.read`, `contenu.gerer` ou `moderation.review` selon le périmètre. Les méthodes publiques, personnelles et les tâches internes de planification ne sont pas classées comme routes staff sans preuve de leur exposition par une route `/staff/*`.

**Résultat de ce lot :** aucune absence de garde staff n'a été confirmée dans les méthodes d'administration examinées. Cette conclusion porte sur les gardes d'entrée lues et ne vaut pas validation exhaustive des branches internes, des données retournées ni des tests HTTP par rôle.

**À poursuivre :** vérification des autres services de la matrice, revue des branches de mutation/audit, puis couverture HTTP négative et positive USER / MODERATOR / ADMIN sans délégation / ADMIN avec délégation / SUPERADMIN. Les 96 déclarations ne sont pas encore toutes validées.


## Mise à jour du 04/12/2026 — revue complémentaire des services (lot 6)

Lecture complémentaire des services `geo`, `reviews`, `alerts`, `site-header`, `home-forms`, `homepage-settings`, `owner-delegations`, `permission-grants`, `rule-exceptions` et `places`.

- `geo.getForStaff` exige une session staff ; les méthodes de modification/suppression sont limitées au propriétaire de l'annonce avec vérification SQL d'appartenance et audit. La lecture staff est en lecture seule.
- Les méthodes de modération des avis (`reportsOpen`, `hide`, `dismissReports`) vérifient `moderation.review`. Les autres méthodes de `reviews` examinées sont des opérations personnelles/publicitaires et sont limitées à l'utilisateur ou au profil concerné.
- `alerts.listAll`, `suspend` et `plans` exigent le rang ADMIN ; `savePlan` exige SUPERADMIN. Les opérations individuelles d'alerte vérifient l'appartenance à l'utilisateur.
- Les écritures et lectures staff de `site-header`, `home-forms` et `homepage-settings` vérifient `contenu.gerer`. Les soumissions publiques de formulaires restent séparées des fonctions d'administration.
- `owner-delegations.list/grant/revoke` utilisent toutes le helper `requireSuper` (SUPERADMIN) ; `accessFor` exige ADMIN minimum ; `gate/canAccess` distinguent MODERATOR (modération seulement), ADMIN (délégation explicite) et SUPERADMIN.
- Les trois opérations de `permission-grants` vérifient les droits administratifs requis ; `rule-exceptions` protège les modifications et exceptions Premium par les permissions/rangs attendus.
- Toutes les méthodes de gestion de pays/quartiers de `places` appellent une garde SUPERADMIN commune. Les lectures publiques sont séparées et limitées aux pays/quartiers actifs.

**Résultat du lot :** aucune absence de garde staff confirmée dans les méthodes d'administration examinées. Les contrôles d'appartenance des méthodes publiques/personnelles ont été distingués des permissions staff afin d'éviter de classer à tort les opérations utilisateur comme des routes d'administration.

**Limite :** lecture statique des gardes d'entrée ; les tests HTTP positifs/négatifs par rôle, les chemins d'erreur, les scénarios de délégation révoquée et les contrôles de données retournées restent à exécuter ou à compléter.
