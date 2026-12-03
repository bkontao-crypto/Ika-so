# Cartographie des routes administratives — contrôle complémentaire Phase 0
> État recalculé le 03/12/2026 sur la branche TASK-025 : 216 endpoints runtime (95 GET, 90 POST, 29 PUT, 2 DELETE) issus de 215 déclarations statiques ; 119 gardes explicites et 96 contrôles au niveau service. CI code #3128 : 913 tests réussis, 0 échec, 0 ignoré. La revue HTTP exhaustive par rôle reste ouverte.

Date : 2 décembre 2026  
Commit applicatif examiné : `d82556bf11af1bc10626335d8d43328f0b8ad6fa`  
Fichier principal : `server/routes/index.js`  
Nature : extraction et revue statique. Aucune requête HTTP n'a été exécutée pendant cette revue.

## 1. Inventaire du routeur principal

215 déclarations de routes dont le chemin commence par `/staff/` ont été extraites du fichier principal.

| Méthode | Nombre |
|---|---:|
| GET | 94 |
| POST | 90 |
| PUT | 29 |
| DELETE | 2 |
| **Total** | **215** |

Classification de la forme du contrôle présent dans chaque bloc de route (catégories exclusives) :

| Contrôle visible dans la route | Nombre | Interprétation |
|---|---:|---|
| `requireOwnerGate` ou `requireOwnerModule` | 69 | garde de rôle/délégation Owner Center |
| `requireStaff` | 7 | garde directe par rang |
| `requirePermission` | 1 | permission nommée directement dans la route |
| `requireUser` sans garde métier visible dans le bloc | 138 | l'autorisation doit être vérifiée dans le service appelé |
| **Total** | **215** | |

46 déclarations occupent plusieurs lignes. Le comptage est établi sur les blocs complets de déclarations, pas uniquement sur la première ligne.

Attention : `requireUser` vérifie l'authentification, pas à lui seul le droit d'effectuer une action administrative. Les 96 routes de cette catégorie ne sont donc pas déclarées sécurisées sur cette seule base ; elles doivent être reliées et vérifiées service par service.

Cet inventaire ne couvre que `server/routes/index.js`. Il ne prétend pas recenser les routes éventuellement montées par d'autres routeurs.

## 2. Modèle de garde observé

- `requireOwnerGate(req, module)` appelle `ownerDelegations.gate`. La fonction exige au moins MODERATOR ; un MODERATOR passe pour les actions de modération historiques, un ADMIN doit avoir la délégation du module, un SUPERADMIN passe.
- `requireOwnerModule(req, module)` appelle `ownerDelegations.canAccess`. SUPERADMIN a tous les modules ; MODERATOR a le module moderation ; ADMIN doit disposer de la délégation correspondante.
- `accounts.requireStaff(userId, minimum)` utilise MODERATOR par défaut, vérifie le rang minimum, l'état du compte et la porte MFA.
- `accounts.requirePermission(userId, permission)` refuse par défaut les permissions inconnues, comptes ordinaires, bannis ou restreints ; il applique également la porte MFA.
- Les contrôles de rang et les permissions nommées coexistent. La présence de `requireUser` dans une route ne dispense pas de vérifier le service métier appelé.

## 3. Contrôles de services confirmés par lecture du code

### Modération et confiance
- `moderation.decide`, `dismissReport` et `hideComment` exigent `moderation.review`.
- `moderation.setAccountStatus` exige `moderation.restrict`.
- `moderation.setFeatured` exige `contenu.gerer`.
- `trust.decideProof` vérifie d'abord le rang de personnel, puis `trust.proof_review` ou `trust.agency_badge` selon la pièce.
- `trust.revokeBadge` exige `trust.badge_remove`.
- Les opérations de liste noire exigent `trust.blacklist`.
- Les files de pièces, historiques et alertes utilisent `requireStaff` (MODERATOR minimum). Cela permet au personnel de modération de consulter les files nécessaires à son travail ; les routes de pièces historiques et de téléchargement appliquent en plus la garde de module trust.

### Comptes, délégations et permissions
- `ownerDelegations.list/grant/revoke` exigent SUPERADMIN.
- `permissionGrants.list/grant/revoke` exigent `permissions.grant`; les octrois sont limités par `assertCanGrant`, les permissions non délégables sont refusées et les changements sont journalisés.
- `moderation.setStaffRole` exige SUPERADMIN, interdit l'auto-modification et sérialise les changements avec un verrou transactionnel.
- Les réglages de règles et exceptions sensibles exigent SUPERADMIN ou le rang configuré.

### Données, statistiques et administration
- Les vues analytiques détaillées exigent `analytics.read`.
- Les changements de pondérations, diffusions, statuts de visites et rapports d'administration exigent `owner.stats`.
- Les paramètres de monétisation exigent `economie.modules`, le catalogue produits `economie.produits`, et les changements de prix `economie.tarifs`.
- Les services de partenaires contrôlent `contenu.gerer`.
- Les 48 routes rattachées à `stats` contrôlées dans ce lot vérifient `owner.stats` pour les actions de gestion (offres, sauvegardes et vérifications, réglages globaux, logo, pages légales, SEO, newsletters, langues, catégories, réclamations, incidents, campagnes et exports) ; les vues d'analytique annonceur utilisent `analytics.read`. Les rapports PDF réutilisent une méthode de lecture protégée.
- Les plans de boost : lecture ADMIN, modification SUPERADMIN. Les alertes sauvegardées et leur suspension exigent ADMIN.
- Le centre de parrainage utilise `economie.partenaires`, `economie.tarifs` et `economie.commissions` selon l'opération ; l'interrupteur du journal des commissions exige une confirmation explicite.
- Les abonnements d'agence utilisent `economie.produits` ; les commandes `economie.paiements` et les demandes de remboursement `economie.remboursements`.
- Le centre des activations, l'octroi Premium administratif et la gestion des pays/quartiers exigent SUPERADMIN.
- La modération des images de profils, avis, commentaires et signalements utilisateurs exige `moderation.review` et les motifs requis sont journalisés.
- Les opérations de sauvegarde, paramètres globaux, journal de sécurité et exports Owner Center contrôlent les permissions/rangs Owner requis dans leurs services.

Ces points sont des vérifications ciblées de services et non une attestation de couverture exhaustive des 215 routes.

## 4. Contrôles supplémentaires des services délégués et couverture des tests

### Services à forte portée vérifiés
- Le groupe des 48 routes statistiques/Owner qui délèguent à `stats` contrôle `owner.stats` dans les opérations sensibles : gestion des offres, sauvegardes et vérifications, réglages globaux, logo, pages légales, SEO, newsletters, diffusion, langues, catégories, réclamations, incidents, campagnes et exports. Les analyses d'annonceurs et classements utilisent `analytics.read`. Les rapports PDF appellent un service de lecture déjà protégé.
- Les services de personnalisation (`site-header.js`), formulaires d'accueil (`home-forms.js`) et réglages de la page d'accueil (`homepage-settings.js`) vérifient `contenu.gerer` pour les lectures staff et les modifications.
- La gestion des pays/quartiers (`places.js`) utilise une garde Superadmin interne.
- Les plans de boost sont consultables par ADMIN, mais leur modification est réservée au SUPERADMIN.
- Les abonnements agences contrôlent `economie.produits` pour la consultation et la modification des plans.
- Les opérations de parrainage utilisent des permissions séparées : `economie.partenaires`, `economie.tarifs`, `economie.commissions`, etc. Le journal des commissions exige une confirmation explicite et est documenté comme coupé par défaut.
- Les commandes et remboursements contrôlent `economie.paiements` ou `economie.remboursements`.
- Le service `alerts` exige ADMIN pour la gestion des alertes enregistrées et SUPERADMIN pour modifier les plans de boost.

### Limites de la couverture de tests observée
- `test/permissions-db.test.js` couvre la cohérence des permissions, les rôles, les octrois temporaires et les permissions non délégables au niveau service/base.
- `test/interdictions-http.test.js` teste un échantillon HTTP : USER et ADMIN sont refusés sur la promotion Superadmin, l'auto-octroi de permission et le réglage MFA ; USER est refusé sur `/staff/permissions`.
- `test/superadmin-mfa-db.test.js` teste le deuxième emplacement, le refus d'un troisième, le déblocage d'un emplacement après rétrogradation et les délais MFA.
- Aucun de ces tests ne démontre une couverture HTTP négative de chacune des 215 routes. Le cas d'un compte `SUPERADMIN` historique sans `superadmin_slot` n'est pas couvert.

### Accès au répertoire des comptes et sanction — état corrigé sur branche
- La matrice métier attribue la gestion des membres aux ADMIN ; le rôle MODERATOR est défini pour les annonces, contenus, documents et demandes de renseignements.
- `GET /staff/accounts` renvoyait nom complet, téléphone, rang et état du compte tout en exigeant seulement `moderation.review`, permission accessible au MODERATOR. Ce niveau d'accès était trop large pour le répertoire complet.
- Correction préparée : la route exige `requireOwnerModule(req, "users")` et `moderation.listAccounts` exige `requireStaff(userId, "ADMIN")`. ADMIN doit avoir la délégation `users`, SUPERADMIN conserve l'accès, MODERATOR est refusé avant lecture des coordonnées.
- `POST /staff/accounts/:id/status` reste distinct : module `moderation`, permission `moderation.restrict`, vérification de rang par `assertCanSanction`. MODERATOR peut restreindre un rang inférieur ; seul ADMIN peut bannir ; aucun acteur ne sanctionne un rang égal ou supérieur.
- Tests HTTP et service ajoutés/actualisés sur la branche `audit/phase-0-staff-routes-2026-12-03`. CI du dernier HEAD en cours ; correction non fusionnée et non déployée.

### Écart de fonctionnement des délégations Owner Center (DEC-003) — toujours ouvert
- `server/services/owner-delegations.js` déclare 28 modules délégables ; `matrice-owner-center.json` classe notamment dashboard, overview, activity, charts, trends, regions, report, report.pdf, premium-funnel, subscriptions, CRM, pipeline, visits, complaints, incidents, marketing, campaigns, monitoring, health et agencies comme délégables à ADMIN.
- `public/js/owner/main.js` affiche les modules selon `access.modules`, et `v-modules.js` permet au SUPERADMIN de les attribuer. L'interface peut donc afficher ces modules à un ADMIN.
- Cependant `server/services/owner-center.js` utilise une fonction `guard(userId) = accounts.requireStaff(userId, "SUPERADMIN")` dans ses méthodes, notamment `dashboard` et `feed`. Les routes `GET /staff/owner/dashboard` et `GET /staff/owner/activity` appellent ces méthodes après `requireOwnerModule` : la délégation route peut réussir, puis le service renvoie 403 à l'ADMIN.
- Les autres modules de statistiques utilisent plusieurs méthodes `stats` protégées par `owner.stats`, code placé dans `SUPER_ONLY` et `NON_DELEGABLE` de `server/lib/permissions.js`. Ainsi, les routes `/staff/owner/overview`, `/crm`, `/report.pdf`, `/premium-funnel`, `/regions`, `/subscriptions`, `/report`, `/pipeline`, `/trends`, `/charts`, `/visits/:id/status`, `/complaints` (vue et actions), `/incidents` (liste et actions), `/marketing`, `/campaigns`, `/monitoring`, `/health` et `/agencies` restent refusées à ADMIN par `owner.stats` ou par la garde SUPERADMIN du service Owner. Les sous-routes `visits`, `complaints`, `incidents` et les actions `campaigns/:id` utilisent en outre `requireUser` sans module gate dans le routeur ; elles restent protégées actuellement par `owner.stats`, mais une future ouverture ADMIN nécessitera d'ajouter le gate du module correspondant.
- `test/owner-center.test.js` affirme « tout est réservé au SUPERADMIN » pour les méthodes Owner Center ; `test/permissions-service.test.js` affirme que `owner.stats` est SUPERADMIN-only et jamais délégable (56 statistiques) ; `test/delegable-modules.test.js` confirme parallèlement la liste des modules DEC-003. `test/permissions-db.test.js` confirme le caractère non délégable de owner.stats. Aucun test HTTP n'établit qu'un ADMIN muni d'une délégation peut utiliser ces modules.
- Le rapport E2 explique que le guard historique du service Owner Center reste SUPERADMIN-only et que l'intégration devait se faire module par module. Les routes et l'interface ont évolué, mais les services correspondants n'ont pas tous été alignés. C'est un écart d'implémentation/contrat, pas une fuite d'accès.
- Décision nécessaire : rendre effectivement accessibles à ADMIN les modules explicitement délégués avec des permissions limitées et journalisées, ou retirer ces modules de la liste délégable et de l'interface. Ne pas élargir globalement `owner.stats` : il est actuellement non délégable pour une raison de sécurité.

### Constat critique historique — `requireOwnerGate` laissait passer MODERATOR sans garde service suffisante (corrigé PR #134)
- **État actuel après PR #134 fusionnée le 03/12/2026 : corrigé.** `ownerDelegations.gate` laisse passer MODERATOR uniquement pour `moderation` ; les autres modules sont refusés. ADMIN doit disposer de la délégation explicite et SUPERADMIN conserve l'accès global. Le constat détaillé ci-dessous décrit le défaut historique avant correction.
- Les routes `/staff/premium-requests/*` et `/staff/premium-refunds/*` appellent `requireOwnerGate("payments")`, mais les méthodes staff de `premium-requests.js` ne vérifient ni `requireStaff`, ni `requirePermission`, ni `ownerDelegations`. Elles permettent la lecture des dossiers, la validation des étapes, les décisions APPROVE/REJECT, l'ajout manuel de durée Premium et la clôture du suivi de remboursement.
- `/staff/requests-hub` est accessible dès MODERATOR ; `requestsHub.summary` utilise `ownerDelegations.gate` pour les sections `agencies` et `payments`. Le MODERATOR voit alors les demandes annonceur (nom/e-mail/type/statut) et Premium (nom, mois, payé/non payé, étapes). `notifyStaff` utilise le même filtre et peut envoyer des notifications de modules agences/paiements aux MODERATOR.
- Les routes `/staff/star-badge-*` appellent `requireOwnerGate("trust")`. Dans `star-badge.js`, `listForStaff`, `completeStep`, `undoStep`, `decide`, `revoke` et `sweep` n'ont pas de garde interne ; `saveSettings` et `viewDocument` n'exigent que `requireStaff` au seuil MODERATOR par défaut. Les routes permettent donc à un MODERATOR de modifier les réglages du badge, approuver/révoquer des badges, déclencher la purge et consulter les pièces.
- Ces actions sont incompatibles avec la matrice des droits, qui réserve les décisions Premium/badges à ADMIN sur délégation ou SUPERADMIN. Le commentaire de route du badge précise également « superadmin, ou administrateur auquel le module Confiance a été délégué ».
- Les tests métier Premium et badge injectent un faux `requireStaff` qui ne contrôle aucun rôle ; ils ne démontrent pas les refus MODERATOR sur les routes HTTP ni sur les méthodes directes.
- Qualification : risque d'élévation de privilèges et de divulgation d'informations internes du personnel, priorité critique. Le chemin d'accès est démontré par le code ; aucune utilisation réelle n'est démontrée, car les journaux de production n'ont pas été consultés.
- Correction après autorisation : exclure MODERATOR au niveau des routes (garde de module qui ne le laisse pas passer) ET ajouter une permission métier interne par méthode. Clarifier si ADMIN délégué peut décider Premium/badges ou si ces décisions restent SUPERADMIN-only, car `premium.decide` est actuellement `SUPER_ONLY` alors que la matrice métier indique Admin sur délégation.

## 5. Écart Superadmin historique — corrigé dans PR #134

**État actuel après PR #134 fusionnée le 03/12/2026 :** `accounts.requireStaff` et `accounts.requirePermission` refusent maintenant un SUPERADMIN sans emplacement `PRINCIPAL` ou `SECONDARY`, et `moderation.setStaffRole` protège le dernier titulaire actif. Le scénario ci-dessous décrit le risque historique avant ces correctifs.

La migration 093 garantit au plus deux valeurs uniques de `superadmin_slot` (PRINCIPAL et SECONDARY) et le service de promotion refuse un troisième nouveau Superadmin. Cependant :

- un compte historique peut conserver `staff_role = 'SUPERADMIN'` avec `superadmin_slot = NULL` ;
- `accounts.requireStaff` et `accounts.requirePermission` contrôlent le rang et le statut du compte, mais pas la présence d'un emplacement ;
- les services `ownerDelegations`, `permissionGrants`, `superadminSettings` et plusieurs services critiques s'appuient sur ces gardes.

Ainsi, le plafond des emplacements est garanti, mais l'exclusivité des privilèges à deux comptes ne l'est pas pour un éventuel surplus historique. Le test `superadmin-mfa-db.test.js` vérifie le deuxième emplacement, le refus d'un troisième et la libération d'un emplacement ; il ne crée pas de compte Superadmin sans emplacement puis ne vérifie pas le refus de ses actions privilégiées.

Aucune donnée de production n'a été consultée. Aucune régularisation automatique n'est proposée sans décision du propriétaire.

### Accès MODERATOR à l'Owner Control Center — corrigé sur branche
- La matrice `docs/etape-1/matrice-owner-center.json` dit que les modérateurs et utilisateurs n'ont aucun accès à l'Owner Center.
- Correction préparée : `ownerDelegations.accessFor` exige maintenant le rang ADMIN minimum. MODERATOR reçoit 403 sur `/staff/owner/access` et ne charge plus le shell.
- La capacité de modération reste disponible hors Owner Center : `ownerDelegations.gate/canAccess` continue d'autoriser le MODERATOR uniquement sur le module `moderation`. Les routes de modération ne sont donc pas retirées.
- Tests service et HTTP ajoutés pour vérifier le refus du shell et la conservation de la garde de modération. Non fusionné/non déployé.

## 6. Limites et travaux restants

1. Établir une table route → service → garde métier → test HTTP négatif pour chacune des 215 routes, en traitant l'écart MODERATOR → restriction de compte.
2. Examiner les 96 routes dont la garde est déléguée au service, en particulier les actions de paiement, remboursements, campagnes, paramètres, utilisateurs, pièces, partenaires et exports.
3. Ajouter, après autorisation de modification applicative, un test pour un compte `SUPERADMIN` sans `superadmin_slot` et décider de la politique de refus/régularisation.
4. Vérifier par tests HTTP les rôles USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation et SUPERADMIN, y compris compte restreint/banni et MFA.
5. Comparer cette cartographie au déploiement réel uniquement dans le cadre d'une procédure autorisée.

## 7. Écarts documentaires connexes
- `Important/PLAN_ROLES_PERMISSIONS.md` contient encore une ancienne proposition de migration indiquant que les Superadmin excédentaires deviendraient ADMIN avec droits conservés ; la migration 093 et la livraison MFA indiquent au contraire qu'un éventuel surplus reste SUPERADMIN sans emplacement, à régulariser manuellement. Le code actuel suit la seconde formulation.
- L'en-tête de `server/services/mfa.js` affirme encore que le service n'est pas branché aux routes : ce commentaire est obsolète. `staffGate` est raccordée aux gardes comptes et, après PR #134, applique le refus fail-closed lorsque l'obligation MFA est active, le délai de grâce écoulé et la clé absente. La présence réelle de la clé dans Render reste non vérifiée.
- La cartographie historique du 11/11 et l'introduction de `docs/etape-1/MATRICE_DROITS.md` indiquent que les permissions nommées ne sont pas branchées, ce qui est périmé depuis leur intégration dans les services. `server/lib/permissions.js` conserve également un commentaire disant que les trois codes de la migration 065 ne sont pas encore en base, contredit par la migration et le test PostgreSQL.

## 8. Garde-fous

- Analyse statique seulement ; pas de base de production, Render ou Neon consultés.
- Aucun code applicatif, schéma SQL ou script de sauvegarde modifié.
- Aucun test de restauration exécuté.
- Aucune migration, activation commerciale, fusion ou mise en production.
- La Phase 0 reste ouverte tant que la matrice complète et les preuves de tests ne sont pas terminées.


## 03/12/2026 — Revue complémentaire des accès au répertoire des comptes
- Constat confirmé dans le code : `moderation.listAccounts` renvoyait nom complet, téléphone, rôle et état du compte et ne demandait que `moderation.review`, permission attribuée au MODERATOR. L'ordonnance décrit les Admins comme responsables de la gestion des membres, tandis que le périmètre des Modérateurs porte sur les annonces, contenus, documents et demandes de renseignements.
- Correction préparée sur la branche `audit/phase-0-staff-routes-2026-12-03` : `GET /staff/accounts` exige `requireOwnerModule("users")` et le service exige `requireStaff("ADMIN")`. Cela applique le principe de moindre privilège et la délégation explicite Option A.
- La restriction de compte reste séparée : `POST /staff/accounts/:id/status` demeure dans le module `moderation`, avec la permission `moderation.restrict` et la vérification du rang cible par `assertCanSanction`.
- Tests ajoutés/actualisés : HTTP USER/MODERATOR/ADMIN sans délégation/ADMIN délégué/SUPERADMIN et test service vérifiant qu'un MODERATOR refusé ne déclenche aucune lecture du répertoire.
- Cette correction est en branche de travail, non fusionnée et non déployée ; résultat CI à confirmer avant toute déclaration de validation.


## 03/12/2026 — Réconciliation du nombre d'endpoints réellement enregistrés
- Le tableau historique ci-dessus compte 215 déclarations statiques de route dans `server/routes/index.js`. Une déclaration se trouve dans une boucle `for (const format of ["csv", "pdf"])` et enregistre deux chemins GET distincts : `/staff/owner/activity/connections.csv` et `.pdf`.
- Le routeur construit en test enregistre donc **216 endpoints runtime** : 95 GET, 90 POST, 29 PUT et 2 DELETE. Les 215 blocs statiques sont maintenant classés : 81 gardes explicites et 134 blocs dont la permission métier est contrôlée dans le service. La boucle ajoute un endpoint GET supplémentaire dans la seconde catégorie.
- Le test `test/staff-routes-guard.test.js` distingue maintenant les deux cardinalités : 216 endpoints dynamiques et 215 déclarations statiques. Le contrôle statique des appels de service a aussi été renforcé pour vérifier chaque appel métier identifié, et non seulement un appel quelconque dans le bloc.


### Complément P0-16 — décompte des modules incohérents
La revue étendue identifie 20 modules annoncés délégables mais bloqués côté service pour un ADMIN : `dashboard`, `activity`, `overview`, `crm`, `report.pdf`, `premium-funnel`, `regions`, `subscriptions`, `report`, `pipeline`, `trends`, `charts`, `visits`, `complaints`, `incidents`, `marketing`, `campaigns`, `monitoring`, `health` et `agencies`. `owner.stats` demeure non délégable par décision de sécurité (migration 065) ; ne pas le rendre délégable globalement. La résolution doit préserver DEC-003 tout en introduisant des permissions spécifiques par module, ou faire arbitrer la liste des modules réellement délégables.

- Après ajout de `requireOwnerModule("report")` aux quatre API GET `/staff/stats/*`, la classification statique est 81 déclarations à garde explicite + 134 à garde de service. En runtime, cela donne 81 endpoints explicites + 135 endpoints service (boucle CSV/PDF incluse).


## 03/12/2026 — module Alertes programmées
- Les endpoints `/staff/alerts`, `/staff/alerts/:id/suspend` et `/staff/boost-plans` étaient protégés uniquement par le rang ADMIN dans le service, sans délégation de module. Un ADMIN sans délégation pouvait donc les appeler directement.
- Création du module distinct `alerts` dans `DELEGABLE_MODULES`, le catalogue de délégation et `MODULE_OF` (la page n'est plus rattachée à `moderation`). Les trois routes exigent `requireOwnerModule(alerts)` ; l'édition globale des formules reste SUPERADMIN-only.
- Reclassification : 112 gardes explicites + 103 contrôles service = 215 déclarations statiques ; 216 endpoints runtime.


## 03/12/2026 — Option A / accès modules / documents
- ADMIN ne reçoit plus implicitement les permissions administratives sensibles ; les octrois individuels restent gérés par le Superadmin. Migration 118 préparée avec rollback, non exécutée.
- `/staff/moderation-audit` et PDF exigent `audit.read`; lecture des règles officielles exige `rules`, écriture Superadmin-only.
- Modules `alerts` et `rules` séparés du Owner Center ; `alerts` n'est plus accessible par simple délégation `moderation`.
- MODERATOR n'ouvre plus le shell Owner Center ; il conserve les routes de modération autorisées hors de ce shell. Les routes de confiance utilisent `requireTrustAccess` : Moderator via moderation, Admin via trust.
- Les preuves AGENCE sont masquées sans `trust.agency_badge` ; les pièces personnelles restent accessibles aux rôles disposant de `trust.proof_review` et du module requis.
- Répartition actuelle : 91 gardes explicites + 124 gardes de service = 215 déclarations / 216 endpoints runtime.


## 03/12/2026 — alignement des modules Owner Center délégués
- Tableau de bord : `analytics.read`; journal, connexions, traçage et exports : `audit.read`; le flux d'activité du dashboard est masqué sans audit.read.
- Analytics des modules délégués : `analytics.read` + module correspondant.
- Écritures pipeline/campagnes : `contenu.gerer` + module ; réclamations/visites/incidents : `moderation.review` + module.
- Réglages globaux, poids, sauvegardes/restaurations, sécurité du journal et finance restent Superadmin-only.
- Les routes activity, complaints, incidents, visits, campaigns et exports ont reçu leurs gardes de module. Inventaire : 112 gardes explicites + 103 contrôles service.


## Mise à jour du 03/12/2026 — délégation explicite du module partenaires
- Les six routes de gestion des partenaires (`GET/POST /staff/partners`, `PUT /staff/partners/:id`, `POST /staff/partners/:id/status`, `POST /staff/partners/:id/delete`, `POST /staff/partner-logo`) exigent maintenant `requireOwnerModule("partners")` en plus de la permission `contenu.gerer` dans le service.
- Répartition courante : **119 déclarations à garde explicite + 96 déclarations à garde service = 215 déclarations statiques**, soit 216 endpoints runtime.
- La matrice des routes à garde explicite reçoit les six lignes partenaires ; elles sont retirées de la matrice des 96 routes à garde service.
- Cette classification ne prouve pas la matrice positive/négative exhaustive par rôle ; les tests HTTP ciblés et la revue service par service restent en cours.
