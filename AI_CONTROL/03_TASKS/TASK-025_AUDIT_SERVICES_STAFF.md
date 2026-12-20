# TASK-025 — Audit des contrôles de services et délégations staff

Date de création : 3 décembre 2026 — reprise : 15 décembre 2026  
Branche de travail actuelle : `audit/task-025-payouts-access-matrix-2026-12-15`  
HEAD de départ de ce lot : `269f6463c755a76b3c4a52f7b8ea047ec83f7ca6`  
Autorisation : EXEC-001 ACTIVE — corrections réversibles, tests et documentation sur branche dédiée ; fusion réservée au propriétaire.

## Objectif
Poursuivre TASK-024 après la fusion de la PR #140 et TASK-025 lot 1 après la fusion de la PR #141. Vérifier chaque route staff, son contrôle de rôle, sa permission métier et, pour Owner Center, sa délégation de module.

## Corrections livrées

### Lot 1 — quartiers et partenaires (PR #141, fusionnée dans main)
- `server/services/places.js` : `createZones` valide et insère un lot sur une seule transaction PostgreSQL ; une erreur SQL annule le lot. Test de rollback ajouté.
- `server/routes/index.js` : les six routes de gestion des partenaires exigent la délégation Owner `partners` et conservent la permission métier `contenu.gerer` au service.
- CI code du lot 1 : run #3128, 913 tests réussis, 0 échec, 0 ignoré.
- PR #141 : https://github.com/bkontao-crypto/Ika-so/pull/141 — fusionnée le 03/12/2026 par le propriétaire ; commit de merge `91179fbe5aa92f435deef46b8eb39b253f3585be`.

### Lot 2 — modération des avis (branche active, PR à ouvrir après CI)
- `server/services/reviews.js` : `hide` réalise la mise à jour de l'avis, la clôture des signalements et l'audit dans une transaction unique.
- `dismissReports` verrouille et vérifie d'abord l'existence de l'avis ; un identifiant inconnu renvoie 404 et ne produit aucun audit de réussite.
- Nouveau fichier `test/reviews-moderation-atomic.test.js` : 6 tests ciblent transaction, 404, permission, journalisation et rollback.
- CI du HEAD code `26d58d12108d3db9b2be648c5ce81762975e5425` : run #3152, **919 tests réussis, 0 échec, 0 ignoré** ; `npm ci` et `stamp-sw:check` réussis.

## Contrôle de la matrice
- Inventaire attendu sur la branche de test : 230 endpoints runtime / 229 déclarations statiques.
- Répartition attendue par `test/staff-routes-guard.test.js` : 127 gardes explicites / 102 contrôles délégués aux services.
- Les anciens compteurs 216/215 et 119/96 sont historiques ; ces assertions statiques ne constituent pas une matrice HTTP exhaustive.
- Services revus dans les lots précédents : places, partners, owner-delegations, rule-exceptions, activations, monetization, agency-subscriptions, orders, referral, referral-journal, owner-center.
- Revue ciblée supplémentaire du lot 2 : geo, advertiser-center, reviews, alerts, site-header, home-forms, homepage-settings et permission-grants. Les gardes et limites métier de ces services ont été contrôlées ; la correction applicative porte sur reviews.
- La revue des 96 déclarations et la couverture HTTP exhaustive des 216 endpoints ne sont pas terminées. Les services qui partagent plusieurs routes doivent être rapprochés ligne par ligne de la matrice et des permissions attendues.

## Suite immédiate
1. Reprendre les routes restantes par lots, en priorisant les opérations qui écrivent des données, modifient les rôles, traitent des pièces privées ou déclenchent des paiements.
2. Ajouter les tests HTTP positifs/négatifs USER, MODERATOR, ADMIN sans délégation, ADMIN délégué et SUPERADMIN.
3. Contrôler comptes bannis/restreints, MFA, limites, journaux, isolation des données et erreurs.
4. Mettre à jour les matrices et le suivi après chaque lot.
5. Ouvrir une PR en brouillon après validation CI ; fusion et déploiement réservés au propriétaire.

## Exclusions
Aucune migration réelle, aucun déploiement, aucun accès/changement Render ou Neon/production, aucun secret lu, aucun paiement ou SMS réel.

## Addendum de réconciliation — 10/12/2026

- Les PR #147 et #148 sont toutes deux fusionnées dans `main`. PR #148 a été fusionnée le 04/12/2026 à 16:33:47 UTC, commit `da79a7c9addcd86b3a821c6eb8c040768c2bb16c`. La correction de libération de réservation newsletter en cas d'échec de lecture des abonnés est donc intégrée ; ne plus la présenter comme « brouillon » ou « CI à contrôler ».
- Les lots ultérieurs TASK-027 et TASK-028 ont poursuivi les contrôles sur pièces privées, exports, notifications et sanctions. Ils n'ont pas clos la matrice HTTP exhaustive.
- Le test actuel `test/staff-routes-guard.test.js` vérifie 119 gardes explicites et 105 blocs de contrôles délégués au service. Cela reste un contrôle statique de présence des gardes, pas une matrice HTTP positive/négative exhaustive par rôle.
- Statut actuel : **EN COURS**. Restent la comparaison systématique route → gate Owner → permission métier → garde service → effet SQL → audit, les tests HTTP par USER/MODERATOR/ADMIN sans délégation/ADMIN délégué/SUPERADMIN, et les scénarios de compte restreint/banni/MFA.
- Priorité des lots restants : pièces privées, sanctions, rôles, paiements, exports ; puis sauvegarde/restauration sur base PostgreSQL jetable. Aucune restauration sur production.
- Aucune fusion automatique, aucun déploiement, aucun accès/changement Render/Neon/production, aucun secret, aucun paiement ni envoi réel.


## Addendum — reprise sur main après TASK-049 (12/12/2026)

### État de référence
- HEAD main : 87b726fbfdbcd1329a42e9112a0e01fb71dd944f.
- PR #256 / TASK-049 fusionnée par le propriétaire ; CI post-fusion #48962221363 réussie sur les trois jobs : tests PostgreSQL, Docker et Service Worker.
- Aucune PR ouverte au moment de la reprise.
- EXEC-001 est toujours ACTIVE : corrections réversibles, tests et documentation sur branche dédiée ; fusion et déploiement restent exclus.

### Recalage des compteurs
Les chiffres historiques de cette fiche et des matrices du 02/12 (216 endpoints runtime / 215 déclarations ; 119 gardes explicites / 96 contrôles service) sont dépassés. Le test actuel test/staff-routes-guard.test.js, relu sur le HEAD ci-dessus, affirme :
- 226 routes staff runtime ;
- 225 blocs de déclarations statiques ;
- 123 gardes explicites ;
- 102 blocs dont la protection est recherchée au niveau service.

Le même test exécute les 226 routes sans session et vérifie qu'elles renvoient 401 sans atteindre un service. Son analyse statique utilise une heuristique de détection et de résolution des méthodes de service : elle ne démontre pas que chaque rôle est correctement autorisé/refusé, que les permissions métier sont exactes, ni que les effets SQL et journaux sont atomiques. Les compteurs sont ceux attendus par le test actuel, pas une nouvelle certification indépendante de chaque route.

### Réutilisation des travaux antérieurs
- La branche historique audit/task-025-services-batch-5-reprise-2026-12-05 est divergente de main : 3 commits en avance et 903 en retard au moment du contrôle.
- Son fichier docs/etape-0/MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md a le même blob SHA que celui de main : aucune modification unique à reprendre dans cette matrice.
- Ses deux changements CURRENT_TASK.md et LIVE.md décrivent des états de décembre déjà dépassés ; ils ne sont pas cherry-pickés.
- La reprise s'effectue sur une branche fraîche issue du main actuel : audit/task-025-matrix-reconciliation-2026-12-12.

### Couverture déjà présente à réutiliser
test/p0-security-http.test.js contient déjà des scénarios HTTP ciblés, notamment pièces privées et cache no-store, documents personnels/Agence avec permissions distinctes, exports réservés aux modules de rapport, diffusions/newsletters réservées au SUPERADMIN et changement de rôle staff. Ces scénarios doivent être réutilisés et complétés, pas dupliqués.

### Prochain lot
Établir une matrice route par route depuis les 225 déclarations actuelles, relier chaque entrée à ses gardes de route, délégations, permissions, service, effet SQL et audit, puis compléter les tests HTTP positifs/négatifs pour USER, MODERATOR, ADMIN sans délégation, ADMIN délégué et SUPERADMIN. Priorité : documents privés, rôles, sanctions, exports, paiements et MFA. La restauration sera testée uniquement sur une base jetable identifiée.

### Limites et exclusions
Aucun test local n'a été exécuté pendant ce recalage documentaire. La CI post-fusion #48962221363 est vérifiée, mais elle ne clôt pas la matrice exhaustive. Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret, aucun paiement réel et aucune restauration en production.


## Addendum — 15/12/2026 — reprise sur la branche de test

- Reprise sur une branche dédiée issue de `Nouvelle/Conception_de_sponsoring`, commit de base `5d8d9b24455c00476ba76bff1d7eb270eab8d81e`, sous EXEC-001 (niveau A).
- Compteurs attendus par `test/staff-routes-guard.test.js` sur cette branche : 230 routes runtime, 229 déclarations statiques, 127 gardes explicites et 102 contrôles de service. Ces assertions ne constituent pas une revue fonctionnelle exhaustive.
- Relecture de `test/p0-security-http.test.js` : les scénarios couvrent déjà les principales familles de permissions et données privées. La route `POST /staff/owner/visits/:id/status` avait sa garde de module `visits`, mais aucun test HTTP dédié ne vérifiait son comportement pour les rôles et délégations.
- Test HTTP ajouté : USER, MODERATOR, ADMIN sans délégation et ADMIN ayant seulement `analytics.read` doivent être refusés ; ADMIN avec délégation `visits` et SUPERADMIN doivent être autorisés.
- Test PostgreSQL renforcé : ADMIN doit être refusé pour la lecture, le paramétrage, le crédit manuel et le rapprochement du portefeuille de notifications ; ces opérations restent SUPERADMIN-only.
- PR #276 fusionnée par le propriétaire dans la branche de test le 15/12/2026, commit `5096c3eb324a3ac9b775206bd6b899a25a888a27`. Run #49439615804 vérifié : jobs `test`, `docker` et `service-worker` réussis. Aucun défaut d'accès effectif n'est déclaré à ce stade ; l'écart identifié est un manque de couverture de test.
- Suite : vérifier CI, continuer la matrice des routes sensibles et la restauration sur PostgreSQL jetable. Aucune fusion, migration réelle, production, Render ou Neon.

## Addendum — 15/12/2026 — couverture HTTP modération avis et campagnes sponsorisées

- Branche dédiée issue du commit de test 41545d8386816bf9bc3cfc43c0d0d854423207b4, après fusion de PR #277.
- Revue du test test/p0-security-http.test.js et des routes/services correspondants : les actions de modération des avis disposaient de tests service (permission, 404, atomicité), mais pas de tests HTTP sur les deux endpoints ; les actions de prise en charge, décision et recours des campagnes sponsorisées ainsi que la décision des demandes de mise à la une n'avaient pas de matrice HTTP dédiée.
- Ajout de deux tests HTTP P0 couvrant six opérations :
  - POST /staff/reviews/:id/hide et POST /staff/reviews/:id/dismiss-reports : USER refusé ; MODERATOR, ADMIN et SUPERADMIN autorisés par la permission métier moderation.review.
  - POST /staff/sponsored-campaign-cases/:caseId/review, /decision, /appeal/decision et POST /staff/featured-requests/:id/decision : USER, ADMIN sans module et ADMIN délégué à un autre module refusés ; MODERATOR, ADMIN délégué à moderation et SUPERADMIN autorisés.
- Les mocks HTTP vérifient que le service n'est atteint qu'après les gardes attendues. Aucun code de production ni règle métier modifiés ; aucun défaut d'accès effectif n'est affirmé.
- HEAD code avec tests ajoutés : efff77eebb659279fa9d482935b72733bb7c7609. CI #49443172901 déclenchée ; résultats encore en cours au moment de cet addendum.
- Limite : cette couverture cible les chemins HTTP de ces actions ; elle ne remplace pas la matrice route→permission→SQL/audit exhaustive ni les tests PostgreSQL de bout en bout.


## Addendum — 15/12/2026 — réconciliation après fusion PR #278

- PR #278 a été fusionnée par le propriétaire dans `Nouvelle/Conception_de_sponsoring` au commit `588c05e042e11c11d0252de652c8430770807419`.
- Les runs CI de la PR #278 sont tous réussis : #49443172901 et #49443237875 ; pour chacun, les jobs test (avec PostgreSQL), Docker et Service Worker ont conclu `success`.
- Les runs déclenchés sur le commit de fusion, #49444100119 et #49443959772, étaient encore `in_progress` au dernier contrôle ; leur statut post-fusion reste donc à confirmer.
- Le lot #278 ajoute deux tests HTTP P0 couvrant six opérations : masquer/écarter les signalements d'avis ; prise en charge, décision et recours de campagnes sponsorisées ; décision de demandes de mise à la une. La matrice couvre USER, MODERATOR, ADMIN sans délégation, ADMIN délégué au mauvais module, ADMIN délégué à `moderation` et SUPERADMIN selon les routes.
- Aucun code de production, migration ou règle métier n'a été modifié par le lot #278. Aucun défaut d'accès effectif n'est affirmé ; le constat est un manque de couverture HTTP.
- Correction de suivi : CURRENT_TASK et LIVE ont été actualisés sur une branche documentaire dédiée depuis le HEAD de test fusionné. La branche de travail de la PR #278 n'est plus la branche active.
- Prochaine priorité : compléter la matrice route→délégation→permission métier→service→effet SQL→audit, en priorisant les pièces privées, rôles/sanctions, paiements et exports. La preuve de restauration reste limitée à une base PostgreSQL jetable identifiée et autorisée ; aucune opération Neon/Render/production.


## Addendum — 15/12/2026 — décisions annonceur et workflow Badge Étoile

- Reprise sur une branche dédiée depuis le HEAD de test `7f563875aec3c5425cf399721daeff4e348e1912`, après fusion de la PR documentaire #279.
- Vérification des CI antérieures : PR #278 (#49443172901, #49443237875) et ses deux runs post-fusion (#49444100119, #49443959772) réussis ; PR #279 run #49444178034 réussi sur test, Docker et Service Worker.
- Lacune de couverture identifiée : `POST /staff/advertiser-applications/:id/decide` n'avait pas de test HTTP dédié pour distinguer la délégation `agencies` de la permission additionnelle `trust.agency_badge` exigée pour approuver une demande de type AGENCE.
- Tests ajoutés : utilisateur, MODERATOR et ADMIN sans module refusés ; ADMIN délégué `agencies` peut traiter un refus ; l'approbation est refusée sans `trust.agency_badge` et autorisée avec cette permission ou en SUPERADMIN.
- Lacune de couverture identifiée sur les opérations Badge Étoile : les tests existants couvraient la liste, mais pas les étapes, les pièces privées, la décision finale, le retrait ni le sweep.
- Tests ajoutés : ADMIN avec délégation `trust` et permission `trust.agency_badge` peut valider/annuler une étape et consulter une pièce ; ADMIN sans permission est refusé ; document vérifié `Cache-Control: no-store`. Décision finale, retrait du badge et sweep (qui peut purger des pièces selon la rétention) sont testés SUPERADMIN-only.
- Modification limitée à `test/p0-security-http.test.js` et aux fichiers de suivi. Aucun code de production, migration, règle métier ou donnée modifiés.
- Commit de tests : `c4de515ac010c15adca7fca92348069ec85bc026`. CI de ce lot à contrôler après ouverture de la PR.
- Aucun défaut d'accès effectif n'est affirmé : ces tests comblent des lacunes de couverture HTTP et documentent les séparations d'autorisation déjà présentes dans les services.


## Addendum — 15/12/2026 — demandes Premium et exports sensibles

- PR #280 a été fusionnée par le propriétaire dans la branche de test ; run CI #49444819345 vérifié : jobs tests PostgreSQL, Docker et Service Worker réussis.
- Le lot précédent ajoutait la couverture HTTP de la décision des dossiers annonceur et du workflow Badge Étoile ; aucune vulnérabilité n'était affirmée.
- Nouvelle lacune de couverture : les routes de demandes Premium et de suivi des remboursements Premium ne disposaient pas de matrice HTTP dédiée. La revue des services confirme la séparation suivante : file/étapes de demande accessibles à ADMIN minimum (la route exige en plus la délégation `payments`) ; étapes de remboursement et décision finale réservées au SUPERADMIN.
- Tests ajoutés : `GET /staff/premium-requests`, `POST /staff/premium-requests/:id/steps/:step`, `/undo`, `POST /staff/premium-refunds/:id/steps/:step`, `/undo` et `POST /staff/premium-requests/:id/decision`.
- Autre lacune : les exports du répertoire utilisateurs et du journal d'activité n'avaient pas de matrice HTTP dédiée dans `test/p0-security-http.test.js`.
- Tests ajoutés : export utilisateurs protégé par le module `users` et le rôle ADMIN minimum ; exports CSV/PDF du journal protégés par le module `activity` et la permission `audit.read`. Les réponses des exports sont vérifiées `Cache-Control: no-store`.
- Commit de tests : `b1c37fae42bb7bfe92abb3b53cc2de256a0319ba`. CI de ce lot à contrôler après ouverture de la PR.
- Aucun code de production, migration, règle métier, permission ou donnée modifiés. Les mocks de tests vérifient la matrice HTTP et les gardes de service simulées ; ils ne remplacent pas une validation complète des effets SQL et journaux.
- Aucun défaut d'accès effectif n'est affirmé : le lot comble des lacunes de couverture HTTP.


## Addendum — 15/12/2026 — gestion des offres et tarifs

- PR #281 est fusionnée par le propriétaire ; CI #49445619164 vérifiée verte sur les jobs tests PostgreSQL, Docker et Service Worker.
- Relecture des routes `/staff/offers`, `/staff/owner/offers` et du service `server/services/payments.js` : la lecture des offres admin vérifie `payments.manage` ; la création, l'activation/désactivation et la fixation du tarif vérifient `offres.tarifs`. Les écritures produisent un événement d'audit dans le service.
- Lacune de couverture HTTP : aucune matrice dédiée ne couvrait les cinq routes de lecture/écriture des offres.
- Test ajouté : USER, MODERATOR, ADMIN et ADMIN délégué au module `payments` sont refusés ; SUPERADMIN est autorisé pour les cinq routes.
- Routes testées : `GET /staff/offers`, `GET /staff/owner/offers`, `POST /staff/offers/:id`, `POST /staff/owner/offers`, `POST /staff/owner/offers/toggle`.
- Aucun code de production, migration, règle métier, permission ou donnée modifiés. Tests basés sur des mocks de service ; ils valident la matrice HTTP mais pas les effets SQL/audit de bout en bout.
- Aucun défaut d'accès effectif n'est affirmé : le lot comble une lacune de couverture.


## Addendum — 15/12/2026 — webhooks de paiement et parcours de retrait

- PR #282 (offres/tarifs), #283 (propriété des factures, signature et dédoublonnage webhook) et #284 (montant incohérent et remboursement partiel) sont fusionnées par le propriétaire dans la branche de test.
- PR #284 : run CI #49450601190 réussi sur les trois jobs (tests PostgreSQL, Docker, Service Worker).
- Les tests webhook confirment : facture filtrée par paiement et propriétaire ; signature contrôlée avant transaction ; rejeu d'événement dédoublonné ; montant PAID incohérent mis en MISMATCH sans crédit/facture ; remboursement partiel journalisé sans passage à REFUNDED et sans double audit au rejeu.
- Revue des tests existants de journal financier, répartition, portefeuilles et retraits : journal-lecture-pg, journal-financier-pg, revenue-split-pg, wallet-lecture-pg et payouts-pg couvrent déjà les filtres/totaux, séparation devises/essai-réel, répartition prorata/idempotence, soldes, demandes, réservations, concurrence et callbacks PENDING.
- Lacune restante ciblée : le test PostgreSQL payouts-pg vérifie les demandes et le callback en attente, mais ne démontre pas le parcours complet de validation staff et d'écriture de versement manuel.
- Nouveau test ajouté sur la branche dédiée audit/task-025-payout-approval-execution-pg-2026-12-15, fichier test/payouts-decisions-pg.test.js : vérification du moyen, double validation au seuil inclus, refus d'auto-validation, refus ADMIN, seconde validation par un autre SUPERADMIN, exécution simulée, écritures PAYOUT/frais, puis contre-écriture liée après échec et rejeu sans doublon.
- Ce lot est limité aux tests et au suivi. Aucun code de production, migration, permission, règle métier, donnée persistante, fournisseur ou paiement réel modifié.
- CI à contrôler après ouverture de la PR #285. La matrice exhaustive et la preuve de restauration sur base PostgreSQL jetable identifiée restent ouvertes.


## Addendum — 15/12/2026 — cycle de décision et régularisation des retraits

- PR #285 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring`, HEAD `ef850145368fe87de6d5e8154039e054ef8a8580` ; fusion réservée au propriétaire.
- Test PostgreSQL/Express ajouté : `test/payouts-decisions-pg.test.js`. La base est créée à partir de `DATABASE_URL_TEST` dont le nom doit contenir `test`, puis supprimée au nettoyage ; aucun fournisseur réel n'est appelé.
- Scénarios vérifiés : vérification du moyen de paiement ; validation initiale ; seconde validation requise au seuil inclus et attribuée à un autre SUPERADMIN ; auto-validation et ADMIN refusés ; exécution manuelle en mode fake ; écriture PAYOUT négative et PROVIDER_FEE ; échec après versement par contre-écriture PAYOUT positive liée ; rejeu de l'échec sans doublon ; événements de chaque étape conservés.
- Le premier passage CI a échoué parce que le compte de test SECONDARY n'avait pas de slot privilégié. Le fixture a été corrigé en attribuant `superadmin_slot = 'SECONDARY'` ; aucune règle de sécurité applicative n'a été modifiée.
- CI du HEAD final : run push #49453296834 et run pull_request #49453301947 ; jobs tests PostgreSQL, Docker et Service Worker tous réussis. Résumé des tests : 1 204 réussis, 0 échec, 0 ignoré.
- Lot limité aux tests et à la documentation. Aucun code de production, migration, permission, règle métier, configuration, donnée persistante ou paiement réel modifié.
- La matrice exhaustive et la preuve de restauration sur base PostgreSQL jetable identifiée et explicitement autorisée restent ouvertes.



## Addendum — 15/12/2026 — lien de réinitialisation staff

- PR #285 a été fusionnée par le propriétaire dans `Nouvelle/Conception_de_sponsoring` au commit `55cd97dfaa84418ee5309c1cc45a9222d42290a2` ; CI post-fusion #49454443143 réussie.
- Revue de `POST /staff/accounts/:id/reset-link` : la route exige le module Owner `users`, puis le service exige ADMIN minimum, vérifie que la cible est d'un rang strictement inférieur et journalise l'action. La route applique `Cache-Control: no-store`.
- Lacune identifiée : aucune matrice HTTP dédiée ne vérifiait la délégation `users`, la hiérarchie des rangs et l'en-tête privé de cette route.
- PR #286 ajoute ce test dans `test/p0-security-http.test.js` : USER/MODERATOR/ADMIN sans délégation refusés ; ADMIN délégué peut cibler USER ; ADMIN délégué ne peut cibler ADMIN, SUPERADMIN ou son propre rang ; SUPERADMIN peut cibler ADMIN mais pas SUPERADMIN ; réponse autorisée `no-store`.
- PR #286 limitée aux tests ; aucun code de production, migration, permission, règle métier ou donnée modifiés. CI à contrôler.
- La matrice exhaustive route→délégation→permission→service→SQL→audit et la preuve de restauration PostgreSQL sur base jetable identifiée restent ouvertes.


## Addendum — 15/12/2026 — validation et fusion de la PR #286

- PR #286 (`test: cover staff password reset link permissions`) a été fusionnée par le propriétaire le 15/12/2026 à 03:46:41 UTC dans `Nouvelle/Conception_de_sponsoring`.
- Commit de fusion : `fe54e3e9e8fa900d79f09137c61c6b6696eeb57e` ; commit de correction du test : `63ec95f017c3d0b1cb867a31992d3725f2b7c22c`.
- Le premier CI a échoué sur une erreur de syntaxe dans `test/p0-security-http.test.js` (marqueur de test laissé par l'agent). Le marqueur a été remplacé par la déclaration correcte du test ; le second run #49456773405 est entièrement réussi : jobs `test`, `docker` et `service-worker`.
- La PR ne contient que des tests HTTP ; aucun code de production, migration, permission, règle métier ou donnée persistante n'a été modifié.
- La couverture ajoutée concerne `POST /staff/accounts/:id/reset-link` : délégation `users`, hiérarchie de rang entre l'acteur et la cible, refus de rang égal/supérieur et `Cache-Control: no-store`.
- Cette fusion ne clôt pas TASK-025 : restent la matrice exhaustive route→délégation→permission→service→SQL→audit, les scénarios de comptes restreints/bannis/MFA, et la preuve de restauration PostgreSQL uniquement sur une base jetable identifiée et explicitement autorisée.


## Addendum — 15/12/2026 — journal de restauration (tests HTTP)

- Relecture des routes `GET /staff/owner/restores` et `POST /staff/owner/restores` et du service `stats.listRestores` / `stats.logRestore` : les deux opérations exigent `owner.stats`, permission non délégable ; l'écriture insère uniquement une ligne dans `ika_restore_log` et produit un audit. Elle ne lance pas de restauration.
- Lacune de couverture ciblée : le test `owner-backups-access-http.test.js` couvrait les routes de sauvegarde et de vérification, mais pas les deux routes de consultation/journalisation de restauration.
- Deux tests HTTP ajoutés : ADMIN refusé sur lecture et journalisation sans requête SQL ni audit ; SUPERADMIN autorisé, lecture et insertion du journal vérifiées, audit attendu et aucune fonction de sauvegarde/restauration déclenchée.
- Lot de tests uniquement ; aucun code de production, migration, permission, donnée réelle ou opération de restauration modifiés.


## Addendum — 15/12/2026 — sanctions de comptes (tests HTTP)

- Relecture de `POST /staff/accounts/:id/status` : route protégée par le module Owner `moderation`, puis service `moderation.setAccountStatus` exigeant `moderation.restrict`. Le service interdit l'auto-sanction et applique la hiérarchie de rang ; le bannissement masque les annonces, supprime les sessions et journalise l'action dans une transaction.
- Les tests unitaires `moderation-sanctions.test.js` couvraient déjà les règles de service et les effets transactionnels, mais pas la barrière HTTP combinant la délégation Owner et la permission métier.
- Nouveau fichier `test/staff-account-status-http.test.js` : USER et ADMIN sans délégation refusés avant SQL ; MODERATOR délégué autorisé pour RESTRICTED mais refusé pour BANNED ; ADMIN délégué autorisé pour BANNED un USER avec SQL de retrait des annonces/suppression des sessions et deux audits ; auto-sanction et cible de rang égal refusées sans transaction.
- Tests et documentation uniquement. Aucun code de production, migration, permission, règle métier, compte réel ou sanction réelle modifiés.


## Addendum — 15/12/2026 — décisions de commissions et contestations d'apporteurs

- Après fusion de la PR #301, la comparaison des routes staff sensibles avec les tests HTTP existants a identifié une lacune ciblée : `POST /staff/economy/referral/commissions/:id/decision` et `POST /staff/economy/referral/disputes/:id/decision` n'avaient pas de matrice HTTP dédiée.
- Les deux services (`referrals.decideCommission` et `referrals.decideDispute`) exigent `economie.commissions`, permission économique non délégable ; le module Owner `payments` ne suffit donc pas à un ADMIN.
- Nouveau test `test/referral-decisions-http.test.js` : USER, MODERATOR et ADMIN (même avec le module `payments`) sont refusés avant toute requête SQL ou transaction ; SUPERADMIN peut décider une commission et trancher une contestation. Les opérations passent par le vrai service et une base SQL simulée.
- Portée strictement tests et suivi : aucune modification applicative, migration, donnée persistante, paiement ou versement réel. Les effets SQL sont simulés ; cette suite ne remplace pas un test PostgreSQL de bout en bout.
- Branche dédiée issue du commit de fusion PR #301 `9f032164e0a5b51842f8e3e79ed657ee8de104b4`. CI à contrôler après ouverture de la PR.


## Addendum — 15/12/2026 — matrice HTTP des retraits

- Après la fusion de PR #302, la revue du module `server/routes/economy-payouts.js` et des tests PostgreSQL existants a confirmé que le cycle positif de retrait était déjà couvert, ainsi que plusieurs refus ADMIN/USER, mais que le rôle MODERATOR et la matrice complète des routes staff n'étaient pas testés ensemble.
- Le test `test/payouts-decisions-pg.test.js` est étendu pour vérifier les 15 routes staff (liste, réglages, seuils, vérification du moyen, historique, validation, seconde validation, rejet, exécution manuelle/API, vérification API et régularisation) : USER, MODERATOR et ADMIN doivent tous recevoir 403.
- Après les appels refusés, le test vérifie que la demande reste `REQUESTED`, qu'aucun événement supplémentaire n'est écrit et qu'aucune écriture financière liée au retrait n'est créée. Le parcours SUPERADMIN existant reste inchangé.
- Test exécuté dans la CI avec PostgreSQL jetable `DATABASE_URL_TEST` uniquement ; fournisseur fake, aucun transfert ni paiement réel. Le test local n'est pas revendiqué.
- Branche dédiée issue du commit de fusion PR #302 `d09539c6bca0ffe4058cb80a6bdb09a46befcfad`. CI à contrôler avant ouverture de PR.
- Aucun code applicatif, permission, migration, donnée persistante de production, accès Neon/Render ou déploiement modifié. La matrice exhaustive et la preuve de restauration PostgreSQL restent ouvertes.


## Addendum — 15/12/2026 — atomicité du programme d'apporteurs

- PR #303 a été fusionnée par le propriétaire dans `Nouvelle/Conception_de_sponsoring` au commit `e9fd24a947d6f1ce7ec25f040bffb153de5c67e9`. CI #49480724413 : tests PostgreSQL, Docker et Service Worker réussis.
- Revue du code courant : `saveSettings`, `saveRate`, `decidePartner`, `decideCommission` et `decideDispute` écrivaient leur audit hors de la transaction qui portait la mutation métier. Cela permettait une mutation sans audit si le journal échouait.
- Correction en cours sur `fix/task-025-referral-audit-atomicity-2026-12-15` : l'audit reçoit désormais le client transactionnel ; les cinq opérations regroupent mutation et audit ; les notifications de partenaire/commission restent après la transaction. `superadminSettings.set` accepte un client transactionnel facultatif sans modifier le comportement des appels existants.
- Nouveau test unitaire `test/referral-audit-atomic.test.js` : cinq scénarios d'échec d'audit vérifient l'utilisation du client transactionnel et la propagation de l'erreur/rollback ; un scénario vérifie que `superadminSettings.set` réutilise le client sans transaction imbriquée. Ces tests utilisent une transaction simulée ; ils ne prouvent pas seuls le rollback PostgreSQL réel.
- CI à contrôler avant PR/validation. Aucun test local revendiqué ; aucun changement de permission, route, migration, donnée persistante, production, Neon/Render, paiement réel ou déploiement.
- Note de réconciliation : dans le code actuel, `ECONOMY_PERMISSIONS` est entièrement inclus dans `NON_DELEGABLE`, donc `economie.commissions` n'est plus délégable ; certaines notes historiques du rapport du 02/12 sont dépassées sur ce point.


## Addendum — 15/12/2026 — réconciliation après PR #304 à #307

- PR #304 fusionnée par le propriétaire : atomicité mutation/audit des opérations `saveSettings`, `saveRate`, `decidePartner`, `decideCommission` et `decideDispute` du programme d’apporteurs. Les tests d’échec utilisent une transaction simulée ; ils ne démontrent pas un rollback PostgreSQL réel.
- PR #305 : réconciliation documentaire après #304.
- PR #306 fusionnée par le propriétaire ; CI #49482762120 réussie sur `test` (PostgreSQL), `docker` et `service-worker`. Ajout du parcours HTTP autorisé des routes de configuration MFA pour un SUPERADMIN avec session MFA vérifiée, lecture et changement du réglage obligatoire, et vérification de `Cache-Control: no-store`. Aucun code applicatif ni permission modifiés.
- PR #307 fusionnée par le propriétaire ; CI #49483248621 réussie sur les trois jobs. Réconciliation de `CURRENT_TASK.md` et `LIVE.md` après #306.
- Revue ciblée de `server/services/owner-delegations.js` : `gate` et `canAccess` limitent le MODERATOR au module `moderation`, et exigent une délégation explicite pour ADMIN. `test/owner-delegations-moderator.test.js` couvre les refus vers `trust` et `payments`. Aucun défaut d'accès n'est établi sur ce point.
- HEAD de la branche d'intégration après #307 : `41190675a16cbba75ff092ad3ccd6c4b1a96f52c`.
- La matrice route→délégation→permission métier→service→SQL→audit reste incomplète. La restauration PostgreSQL reste interdite tant qu'une base jetable n'est pas identifiée et qu'une autorisation explicite n'est pas obtenue.


## Addendum — 16/12/2026 — rapprochement et remboursement des paiements

- Après la fusion de PR #315, la revue du routeur courant, de `server/services/payments.js` et de `server/lib/permissions.js` a confirmé que `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund` passent par la délégation Owner `payments`, puis par `payments.manage` au service.
- `payments.manage` est actuellement dans `SUPER_ONLY` et `NON_DELEGABLE` ; `MODULE_PERMISSIONS.payments` est vide. La délégation Owner seule ne donne donc pas ce droit à ADMIN, et l'octroi individuel est interdit.
- Lacune de couverture HTTP ciblée : le test P0 existant vérifiait les routes des offres/tarifs, mais pas le rapprochement et le marquage d'un remboursement.
- Test ajouté dans `test/p0-security-http.test.js` : USER, MODERATOR, ADMIN sans module et ADMIN avec le module `payments` sont refusés sur les deux routes ; SUPERADMIN atteint les services.
- Portée tests et suivi uniquement ; aucun code applicatif, permission, migration, donnée persistante, paiement ou remboursement réel modifié. Le test n'a pas été exécuté localement ; CI à contrôler.
- Aucun défaut d'accès effectif n'est déclaré : il s'agit d'une lacune de preuve HTTP, le contrôle service existant étant déjà restrictif.

## Addendum — 16/12/2026 — mutations de la liste noire

- Relecture de `GET /staff/blacklist`, `POST /staff/blacklist` et `POST /staff/blacklist/:id/remove` : les trois routes exigent le module Owner `trust`, puis le service impose la permission métier `trust.blacklist`.
- Le test HTTP existant couvrait la lecture de la liste, mais pas l'ajout ni le retrait. Ces deux mutations étaient donc une lacune de preuve HTTP, pas une faille d'accès démontrée.
- Effet sensible de `blacklistAdd` : insertion de l'entrée, recherche des comptes correspondant au téléphone/e-mail, bannissement des comptes USER trouvés et suppression de leurs sessions. L'ajout et ses deux audits sont dans une transaction. `blacklistRemove` supprime l'entrée et écrit les deux audits dans une transaction.
- Le test d'atomicité existant `test/trust-moderation-audit-atomic.test.js` couvre déjà le rollback simulé si l'audit échoue ; il ne constitue pas à lui seul une preuve PostgreSQL de bout en bout.
- Ajout dans `test/p0-security-http.test.js` d'une matrice HTTP pour ajout et retrait : refus USER, MODERATOR, ADMIN sans délégation et ADMIN délégué `trust` sans permission ; accès ADMIN avec délégation `trust` et permission `trust.blacklist`, ainsi que SUPERADMIN.
- Aucun défaut d'accès effectif n'est affirmé. Tests HTTP et documentation uniquement : aucun code métier, permission, migration, donnée réelle, bannissement réel, session réelle, production, Neon/Render ou déploiement modifié.


## Addendum — 16/12/2026 — matrice HTTP du Centre des activations

- Après fusion de la PR #321, la revue des cinq routes du Centre des activations a confirmé que `overview`, `set`, `verify`, `guide` et `activate` sont protégées dans `server/services/activations.js` par `accounts.requireStaff(actorId, "SUPERADMIN")`.
- Les tests d'intégration PostgreSQL existants (`test/centre-activations.test.js` et `test/centre-activations-guide.test.js`) exercent déjà les parcours réels et refusent notamment les comptes USER/ADMIN. La couverture ne constituait toutefois pas une matrice HTTP homogène : le rôle MODERATOR n'était pas vérifié pour les cinq opérations dans un même scénario.
- Ajout dans `test/p0-security-http.test.js` d'une matrice HTTP sur les cinq endpoints : anonyme → 401 ; USER, MODERATOR et ADMIN → 403 ; SUPERADMIN → 200. Les stubs vérifient qu'aucune opération privilégiée n'est exécutée après un refus.
- Le test de matrice utilise le routeur HTTP avec services stubés ; il ne déclenche aucun vrai changement d'interrupteur, contrôle d'intégration, vérification de configuration ou activation. Les tests PostgreSQL existants restent la preuve distincte des parcours réels de service.
- Aucun défaut d'accès effectif n'est affirmé : le service appliquait déjà la restriction SUPERADMIN ; le lot complète la preuve HTTP par rôle.
- Portée tests et documentation uniquement. Aucun code métier, permission, migration, réglage, activation, donnée persistante, Neon/Render/production ou déploiement modifié.
- Branche dédiée issue du commit d'intégration après PR #321 : `2c53873663da034cbbca8f92deeed10020ce7a2a`. CI à contrôler sur le HEAD final avant ouverture de PR.


## Addendum — 16/12/2026 — matrice HTTP de la modération Découvrir

- Après la fusion de PR #322, le run post-fusion `49711219469` a terminé avec succès sur les trois jobs : tests unitaires + intégration PostgreSQL, Docker et Service Worker. Le HEAD d'intégration est `60d5db7614611f13059b495f8b46fe514611f096`.
- Revue de `server/routes/index.js`, `server/services/owner-delegations.js` et `server/services/discover.js` : quatre routes staff forment le périmètre : `GET /staff/discover/reports`, `POST /staff/discover/:id/hide`, `POST /staff/discover/:id/dismiss` et `POST /staff/discover/:id/restore`.
- Les routes imposent le module Owner `moderation` (`requireOwnerModule` pour la file, `requireOwnerGate` pour les actions) ; les méthodes de service exigent un rôle MODERATOR minimum. La délégation permet l'accès ADMIN au seul module attribué ; MODERATOR reste limité à `moderation`.
- Le test service existant `test/decouvrir.test.js` vérifie déjà le masquage, le rétablissement et les audits `PUBLICATION_HIDE` / `PUBLICATION_RESTORE`, mais ne traverse pas les routes HTTP ni leurs gates Owner. Aucun test HTTP dédié des quatre routes n'a été trouvé dans la matrice P0.
- Ajout dans `test/p0-security-http.test.js` d'une matrice sur les quatre routes : anonyme → 401 ; USER, ADMIN sans délégation et ADMIN délégué au mauvais module → 403 ; MODERATOR, ADMIN délégué `moderation` et SUPERADMIN → 200. Le test vérifie qu'aucun service n'est appelé après un refus.
- Portée strictement tests HTTP et suivi ; les services sont stubés. Aucun masquage, classement, rétablissement, audit réel, code métier, permission, migration, donnée persistante, Neon/Render/production ou déploiement modifié.
- Aucun défaut d'accès effectif n'est affirmé : il s'agit d'une lacune de preuve HTTP. CI du HEAD final de la branche dédiée à contrôler avant ouverture de PR.
- La restauration PostgreSQL reste suspendue tant qu'une base jetable n'est pas identifiée et qu'une autorisation explicite n'est pas donnée.


## Addendum — 16/12/2026 — accès staff à la géolocalisation exacte des annonces

- Après fusion de PR #323, le HEAD d'intégration est `366136e95d97739c5df99e4982e0d73605a4c301`. Le run post-fusion `49712902486` a réussi sur les trois jobs : tests unitaires + intégration PostgreSQL, Docker et Service Worker.
- Revue de `server/routes/index.js` et `server/services/geo.js` : `GET /staff/listings/:id/geo` appelle `geo.getForStaff(requireUser(req), id(req))`. Le service exige `accounts.requireStaff(userId)` (MODERATOR minimum), vérifie l'existence de l'annonce, puis renvoie le point GPS et, le cas échéant, le polygone et les mesures.
- La fonction est explicitement documentée comme lecture du personnel (modération) ; aucune route POST staff n'est déclarée pour la géolocalisation. Les écritures de localisation restent dans les routes personnelles du propriétaire, avec contrôle d'appartenance et audit transactionnel.
- Aucun test HTTP dédié à cette route n'a été trouvé dans `test/p0-security-http.test.js` ni dans la liste des tests spécialisés du dépôt.
- Ajout dans `test/p0-security-http.test.js` : anonyme → 401 ; USER → 403 ; MODERATOR, ADMIN et SUPERADMIN → 200 ; vérification qu'aucun service n'est atteint après refus ; tentative POST sur le chemin staff → 404 sans appel au service.
- Le service HTTP est stubé : ce test prouve la garde HTTP et l'absence de route d'écriture staff, pas l'accès à une vraie localisation, l'isolation SQL ou les audits réels. La vérification SQL d'existence et le contrôle de rôle restent portés par le service.
- Aucun défaut d'accès effectif n'est affirmé. Portée tests et suivi uniquement ; aucune donnée de géolocalisation réelle, code métier, SQL, permission, migration, Neon/Render/production ou déploiement modifié.
- CI du HEAD final de la branche dédiée à contrôler avant ouverture de PR.
- La restauration PostgreSQL reste suspendue jusqu'à identification d'une base jetable et autorisation explicite.


## Addendum — 20/12/2026 — première lacune HTTP du lot de clôture

- Reprise sur branche dédiée `audit/task-025-technical-closure-2026-12-20`, issue de `Nouvelle/Conception_de_sponsoring` au commit `c3842d77a69e44ec6c90d91a101a494f4ef5742b`.
- Relecture des routes `GET /staff/site-footer` et `PUT /staff/site-footer` : les deux doivent exiger `contenu.gerer`. La lecture vérifie la permission dans la route ; l'écriture la vérifie dans `siteHeader.saveFooter`.
- La matrice HTTP P0 ne couvrait pas ces deux routes. Ajout d'un scénario refusant USER, MODERATOR et ADMIN sans permission explicite, et autorisant ADMIN avec `contenu.gerer` ainsi que SUPERADMIN. Le test vérifie aussi qu'aucun service n'est atteint après refus.
- PR #339 ouverte en brouillon vers la branche de test : https://github.com/bkontao-crypto/Ika-so/pull/339.
- Commit du test : `d8af50ba113c5cd174fb32b44bf39f5a3f070523`. Le test local n'a pas été exécuté dans cet environnement ; les contrôles GitHub Actions étaient encore en attente lors de la mise à jour.
- Aucun code applicatif, permission, migration, donnée, configuration, secret, Render, Neon ou production modifié.
- La matrice exhaustive et la preuve de restauration sur base PostgreSQL jetable restent ouvertes.

## Addendum — 20/12/2026 — réconciliation PR #339 et couverture des comptes staff sanctionnés

- PR #339 a été fusionnée dans `Nouvelle/Conception_de_sponsoring` au commit `364d0c2bd2bd60bec1711ab87fb52d2b5de7786b` ; la fusion a été effectuée via GitHub par le propriétaire, pas par cet agent.
- CI de la PR #339 : les jobs `test`, `docker` et `service-worker` ont tous conclu `success`. Le run post-fusion #6147 était encore en cours au dernier contrôle.
- Correction de suivi : les anciennes lignes de ce document qui indiquaient PR #339 « ouverte en brouillon » et CI « en attente » décrivaient l'état avant fusion ; elles sont désormais remplacées par l'état vérifié.
- Nouvelle lacune de couverture ciblée : `test/staff-account-status-http.test.js` ne simulait pas le statut du compte acteur. PR #340 ajoute les cas ADMIN `RESTRICTED` et `BANNED`, même avec délégation `moderation`, et vérifie 403 sans SQL, transaction ni audit.
- PR #340 : https://github.com/bkontao-crypto/Ika-so/pull/340 ; ouverte en brouillon, CI à contrôler. Tests locaux non exécutés dans cet environnement.
- Aucun code de production, permission, migration, donnée réelle, Render, Neon, production ou déploiement modifié par PR #340.


## Addendum — 20/12/2026 — PR #340 et test de restauration PostgreSQL réel

- Contrôle post-fusion de PR #339 : les jobs `test`, `docker` et `service-worker` ont tous conclu `success`.
- PR #340 a été fusionnée par le propriétaire dans `Nouvelle/Conception_de_sponsoring` ; son run CI #6155 a réussi sur les trois jobs `test`, `docker` et `service-worker`. La couverture vérifie désormais qu'un ADMIN dont le compte est `RESTRICTED` ou `BANNED` est refusé même avec délégation `moderation`, sans SQL, transaction ni audit.
- Lacune technique identifiée : `test/restore-check-script.test.js` remplaçait `psql` et `pg_restore` par des faux exécutables ; il ne prouvait donc pas un aller-retour PostgreSQL réel.
- PR #341 — `test/task-025-postgres-restore-roundtrip-2026-12-20` — ajoute `test/restore-check-postgres-roundtrip.test.js`. Le test est activé uniquement si `DATABASE_URL_TEST` pointe vers localhost et une base dont le nom contient `test`. Il crée une base source jetable, produit un dump avec le vrai `pg_dump`, exécute `restore-check.sh` avec les vrais `psql`, `pg_restore` et `sha256sum`, contrôle cinq tables et les volumes, puis vérifie la suppression de la base temporaire.
- La commande `age --decrypt` est simulée ; le test ne valide donc pas le chiffrement/déchiffrement réel. Les tests de script existants restent complémentaires pour les arguments et variables de l'outil.
- PR #341 est ouverte en brouillon vers la branche de test ; tests locaux non exécutés dans cet environnement ; CI à contrôler sur le HEAD final.
- Aucun changement applicatif, migration, donnée de production, secret, Neon, Render, production ou déploiement. Aucune fusion par l'agent.
