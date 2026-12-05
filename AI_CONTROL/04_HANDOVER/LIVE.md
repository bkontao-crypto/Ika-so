# Relais — 05/12/2026 — PR n°186 : résolution de conflit
- Claude, à la demande du propriétaire. `main` intégré dans `audit/task-028-docs-exports-notifications-sanctions-2026-12-05`. Conflit dans `Important/SUIVI.md` : les deux sections (TASK-028 et TASK-027) sont conservées.
- Aucune fusion dans `main`, aucun déploiement, aucune migration réelle.

# Relais — 05/12/2026 — PR n°185 : résolution de conflit
- Claude, à la demande du propriétaire. `main` (`6a9d1b7`) intégré dans `audit/task-027-access-http-matrix-2026-12-05`. Conflit dans `Important/SUIVI.md` : les deux versions sont conservées (les statuts de CI cités y sont datés).
- PR laissée en brouillon, non fusionnée ; aucun déploiement ni migration réelle.

# Relais — 05/12/2026 — PR n°181 : version du cache hors connexion
- Claude, à la demande du propriétaire. Cause de l'échec des 2 contrôles `test` sur `df5bf58` : `stamp-sw:check` (`public/sw.js` périmé après la réconciliation avec `main`).
- Correctif : `npm run stamp-sw` (version `ika-so-1af19a7daf`). Local, PostgreSQL 16 : `stamp-sw:check` à jour ; `npm test` 969/969, 0 échec, 0 ignoré.
- Aucune fusion, aucun déploiement, aucune migration réelle. Suite : confirmer la CI ; fusion réservée au propriétaire.

# Relais — mise à jour du 04/12/2026 — TASK-025 / audit interne

- Rapport : `AI_CONTROL/08_REPORTS/2026-12-04_AUDIT_BRANCHES_INTERNES_JOURNAUX.md`.
- Branche documentaire : `audit/task-025-internal-audit-logs-2026-12-04`.
- Constats prioritaires : E09 (migration 061) ne protège pas UPDATE/DELETE/TRUNCATE ; routes avalent des erreurs d'audit ; opérations Trust et certaines opérations de modération mutent puis auditent hors transaction ; `dismissReport` ne vérifie pas la ligne modifiée.
- `ika_admin_audit` : schéma protégé en ajout seul par migration 022, mais aucune insertion applicative repérée hors fonction de purge ; `accounts.audit` écrit dans `ika_audit`.
- Aucun code ni migration modifiés ; aucune base réelle consultée, aucun accès Render/Neon, aucun secret, aucune migration ni déploiement.
- PR #151 : CI verte sur le HEAD connu, brouillon/non fusionnée. PR #150 : correction restore avec CI verte, brouillon/non fusionnée.
- Prochaine action : préparer un correctif atomique et testable pour journaux E09/Trust/modération, sur branche distincte.

# Relais IKA SÔ — mise à jour du 04/12/2026

- PR #150 : correction DNS rebinding/TOCTOU sur `scripts/restore-check.sh`, commit `a9fca086b9337ebe884632965f3b312a893562ac`. CI #3310 (push) et #3311 (pull_request) réussies : 926 tests, 0 échec, 0 ignoré ; `stamp-sw:check` et `npm ci` réussis. PR brouillon, non fusionnée.
- PR #151 : documentation de la revue de gardes de services TASK-025, lot 5 ; brouillon, non fusionnée. Revue initiale de 8 services consignée dans la matrice. CI de la branche documentaire à vérifier avant validation.
- Poursuite : vérifier les contrôles des services restants, puis construire les tests HTTP par rôle pour les 216 endpoints runtime.
- Aucun accès Render/Neon/production, aucun secret, aucune sauvegarde/restauration réelle, aucune migration ni aucun déploiement.

# Carte de relais — IKA SÔ

## Mission active — TASK-025 (04/12/2026)
- PR #147 fusionnée par le propriétaire : garde DNS/IP/port anti-production et isolation des identifiants PostgreSQL.
- PR #148 brouillon, CI #3282/#3283 réussies : réservation newsletter libérée si la lecture des abonnés échoue.
- PR #149 brouillon, CI #3286/#3287 réussies : réservations e-mail/SMS libérées après échec fournisseur ; limites conservées après succès.
- PR #150 brouillon, branche fix/task-025-pin-restore-endpoint-2026-12-04 : prévention du DNS rebinding via PGHOSTADDR épinglé sur l'adresse vérifiée ; isolation de PGHOSTADDR hérité dans backup.sh et les outils non connectés.
- CI PR #150 : premières exécutions ont signalé des défauts de fixtures/tests, corrigés ; exécution du HEAD actuel en cours.
- Aucun accès Render/Neon/production, aucun secret réel, aucune sauvegarde/restauration réelle, aucune migration, aucun déploiement. Fusion réservée au propriétaire.
- Suite : confirmer la CI #150, puis poursuivre la revue des services staff restants et la couverture HTTP par rôle.

## Mission active — TASK-025 / newsletter et notifications (04/12/2026)
- PR #147 fusionnée par le propriétaire ; garde anti-production de restauration PostgreSQL intégrée.
- PR #148 en brouillon : corrige le verrou de newsletter qui restait actif après un échec de lecture des abonnés, avant tout envoi.
- Fichiers code : server/services/stats.js, test/newsletter-send.test.js.
- Tests ajoutés : réservation libérée en cas d'erreur de lecture ; erreur initiale préservée si la libération échoue.
- CI PR #148 : à vérifier sur le HEAD final.
- Branche de travail : fix/task-025-newsletter-reservation-2026-12-04.
- Aucun e-mail réel, aucun accès Render/Neon/production, aucun secret, aucune migration, aucune fusion ni aucun déploiement.
- Prochaine action : lire la CI de PR #148, corriger les échecs éventuels, puis auditer les réessais et quotas de server/lib/notifier.js.

## Travail complémentaire — TASK-021 (04/12/2026)
- Reprise autorisée par directive explicite du propriétaire ; branche fraîche `feat/task-021-centre-superadmin`, issue du `main` actuel.
- Quatre commandes centralisées, onze réglages en lecture seule, six familles, états actifs non vérifiés ; file des alertes quotidiennes suspendue sans perte lorsque le réglage global est OFF.
- Tests adaptés/ajoutés ; CI et recette restent à contrôler. PR à préparer. Aucun merge, déploiement ni changement de production.
- Fiche : `AI_CONTROL/03_TASKS/TASK-021_CENTRE_SUPERADMIN_HYBRIDE.md`.

---

## Relais — régularisation des branches TASK-025 (05/12/2026)
- Base : main `ca4953d36dc5db835cdac645184082de4abb3594`.
- E09 : PR #174 ouverte, branche réconciliée depuis main ; migration 132, test PostgreSQL et rollback non destructif. CI #3846 réussie.
- Trust/modération : PR #175 ouverte, branche réconciliée depuis main ; mutations métier et journaux historiques/E09 regroupés dans les transactions, tests ciblés repris. CI #3849 en cours au dernier contrôle.
- Anciennes PR #153/#154 et #155/#156 fermées comme versions remplacées ; branches historiques conservées.
- Ne pas ajouter les trois fichiers de suivi partagés dans les PR de code. Les synchroniser uniquement depuis une PR documentaire centrale.
- Aucune fusion dans main, aucun déploiement, aucune action sur Render/Neon/production.


## Relais — newsletter et notifications régularisées (05/12/2026)
- PR #177 : fusion des lots newsletter #160/#161/#162 ; livraison, historique de consentement et lots de 500 dans une seule branche.
- PR #178 : fusion des lots notifications #163/#164 ; portefeuille prépayé et isolation e-mail/SMS/WhatsApp dans une seule branche.
- Anciennes PR #160 à #164 fermées comme versions remplacées ; branches historiques conservées.
- CI #177 et #178 à contrôler sur leurs HEAD réconciliés. Aucune fusion dans main, aucun paiement ni envoi externe réel, aucun déploiement.


## Branches orphelines — état au 05/12/2026
- #179 reprend le plafond Premium des délégations avec migration 124 ; CI réussie.
- Boutons Appeler/WhatsApp : le correctif est déjà dans main ; branche historique redondante.
- TASK-011 : déjà entièrement intégré dans main (étapes 1 à 4, migrations 107/108, service, journal, routes, écran et tests). L'ancienne branche de service est redondante et sa migration 108 ne doit pas être reprise.
- Règles Premium : reprise sélective depuis main dans PR #181 ; CI réussie, 959 tests réussis, 0 échec. Correctifs : rapprochement transactionnel du remboursement à l'étape 2, exception téléphone cohérente, contrôle CinetPay et échappement du reçu.
- Deux Superadmin : ancien comptage dépassé par les emplacements `superadmin_slot`.
- Trois branches de documentation anciennes et deux branches WhatsApp identiques conservées ; 37 branches déjà intégrées conservées comme candidates au nettoyage.
- Aucune suppression de branche ; aucune fusion dans main ; aucun déploiement.


## CI — état final des lots réconciliés (05/12/2026)
- PR #174 E09 : CI réussie, ouverte en brouillon.
- PR #175 Trust/modération : fermée et remplacée par #182 après la fusion de #178.
- PR #177 Newsletter : remplacée par #183 après la fusion de #178 ; CI en cours.
- PR #178 Notifications/portefeuille : fusionnée par le propriétaire dans main.
- PR #179 Plafond des délégations Premium : CI réussie, ouverte en brouillon.
- PR #176 documentation : CI réussie sur le dernier HEAD vérifié.
- PR #181 Premium : CI réussie, 959 tests réussis, 0 échec.
- PR #182 Trust/modération recalée : CI réussie, 965 tests réussis, 0 échec.
- PR #183 Newsletter recalée : CI réussie, 965 tests réussis, 0 échec.
- PR #169 : service worker nettoyé, empreinte validée ; CI réussie, 958 tests réussis, 0 échec.
- PR #170–#173 : CI réussies et branches fusionnables, aucun conflit détecté.


## Autres branches historiques — clôture de l'audit (05/12/2026)
- Audit initial phase 0 : contenu déjà couvert par PR #125 fusionnée ; branche redondante.
- Reprise services batch 5 : documentation seule, PR #151 fermée, aucun code à porter.
- Audit badge Étoile du 26/11 : non fusionné ; ses points sont remplacés par l'audit initial actualisé du 02/12 déjà présent dans main.
- Sécurité deux Superadmin : ancienne logique de comptage remplacée par les emplacements `PRINCIPAL` et `SECONDARY`.
- Deux branches WhatsApp : même SHA et aucune avance sur main.
- Aucun effacement de branche ; conservation de l'historique.

## Passation — TASK-021 / Centre de contrôle Superadmin (05/12/2026)
- **État : code intégré dans `main`, recette fonctionnelle finale non terminée.**
- PR #167 fusionnée le 2026-12-04 à 22:55:40 UTC ; commit de fusion `796b9db5b2f67870e95b0385a4c0270528742ffe`. La branche d'implémentation n'est plus disponible.
- La directive propriétaire initiale interdisait la fusion. La fusion a eu lieu après le dernier compte rendu ; l'initiateur n'est pas établi dans les éléments consultés. Aucun déploiement n'est constaté.
- CI GitHub sur le commit fusionné : [run 47442444382 SUCCESS](https://github.com/bkontao-crypto/Ika-so/actions/runs/47442444382) : `npm ci`, `npm run stamp-sw:check`, `npm test`.
- Inclus : six familles ; quatre commandes centrales (Commentaires, Avis, Messagerie, Collecte d'audience) ; onze réglages métier lecture seule et liens ; états intelligents ; fiches ; protections Superadmin/audit/actorId ; file alertes suspendue sans perte et reprise couverte ; anti-double soumission.
- **À faire pour clore TASK-021 :** recette navigateur mobile + ordinateur ; vérifier les quatre commandes et les onze liens ; vérifier les lectures/suppressions/signalements et traitements engagés pendant coupure ; tester la reprise avec des éléments réellement en attente ; vérifier historique/indisponibilités.
- Aucun fournisseur externe réellement testé ; aucune migration ou donnée de production modifiée ; aucun déploiement confirmé. Ne pas déployer sans autorisation explicite.
- Fiche complète : `AI_CONTROL/03_TASKS/TASK-021_CENTRE_SUPERADMIN_HYBRIDE.md`, §23. Backlog mis à jour.
- Branche de cette passation documentaire : `handoff/task-021-relais-2026-12-05` (basée sur `main`, non fusionnée).


## Recette ciblée — TASK-021 (05/12/2026)
- PR #167 et commit de fusion confirmés ; run #47442444382 SUCCESS, 931 tests réussis, 0 échec/ignoré ; test d'intégration PostgreSQL du Centre exécuté (test 111).
- Six familles, quatre commandes, onze contrôles lecture seule, garde Superadmin, historique et anti-double soumission vérifiés statiquement et/ou par CI.
- Réserves : aucune recette navigateur mobile/ordinateur ; pas de test fournisseur externe ; pas de cycle réel de file d'alertes avec éléments en attente ; effets complets lecture/suppression/signalement pendant coupure non validés.
- Anomalie du lien de fiche d'instruction vers l'ancienne branche corrigée sur PR brouillon distincte : `fix/task-021-instruction-link-2026-12-05`.
- TASK-021 reste ouverte jusqu'à recette navigateur et scénario d'alertes réel en environnement de test. Aucun déploiement ni accès production.

## Itération 2 — reprise des alertes (05/12/2026)
- L'ancien test utilisait une file vide. Un test complémentaire avec ligne en attente simulée a été ajouté dans PR #172 : suspension sans consommation, reprise avec notification interne, second passage sans doublon.
- PR #172 brouillon ; aucun statut CI visible au dernier contrôle : résultat non vérifié. Test simulé, pas encore test PostgreSQL réel.
- PR #171 corrige le lien vers la fiche d'instruction ; CI/statuts non visibles. PR #170 reste brouillon.
- Aucun navigateur ni fournisseur externe testé ; aucune production touchée. TASK-021 reste ouverte.

### CI PR complémentaires — 05/12/2026
- PR #171 : CI réussie sur les deux exécutions, 931/931 tests chacune ; PR toujours brouillon.
- PR #172 : deux jobs CI toujours en cours au dernier contrôle ; pas de verdict final. PR toujours brouillon.

### CI PR #172 — correction du test (05/12/2026)
- Les deux jobs initiaux ont échoué sur la nouvelle assertion du test 86 : `SEARCH_DIGEST` est un littéral SQL, tandis que le paramètre `$3` contient le titre de notification. Les 931 autres tests passaient.
- Assertion corrigée sur la branche PR #172 ; nouveau commit `0747ae3345a7ab589e76fcb747c8fba0b2a032e3`.
- Nouvelle CI pas encore publiée au contrôle ; PR #172 reste brouillon, non fusionnée. Vérifier les deux jobs avant de conclure.
- Aucun merge, déploiement ou accès production.


### Résultats CI et test PostgreSQL — 05/12/2026
- PR #172 : après correction, les deux jobs sont verts ; 932/932 tests réussis dans chaque exécution, 0 échec, 0 ignoré. PR reste en brouillon.
- PR #173 : nouveau test d'intégration PostgreSQL réel ajouté dans un fichier séparé ; base jetable créée/supprimée par le test, garde `DATABASE_URL_TEST` + nom contenant `test`. Test couvre conservation pendant OFF, consommation + notification lors du ON, et absence de doublon au second passage.
- PR #173 brouillon ; CI en cours au dernier contrôle. Ne pas déclarer l'intégration validée avant résultat CI.
- Aucun merge, déploiement, migration ou accès à une base de production.


## CI PostgreSQL PR #173 — 05/12/2026
- PR #173 (`fecef68ddb41d847b5607b61a20fe7e062e9bafe`) : deux jobs CI réussis ; chacun rapporte 932 tests, 932 réussis, 0 échec, 0 ignoré.
- Les journaux montrent `DATABASE_URL_TEST` configurée et l'exécution effective du sous-test « PostgreSQL : la file d'alertes survit à la suspension et se vide une seule fois à la reprise » (test 82).
- Le test d'intégration avec base PostgreSQL jetable est donc validé en CI. PR toujours brouillon, non fusionnée.
- Restent : recette navigateur mobile/ordinateur, contrôle des quatre commandes et onze liens, effets métier complets pendant coupure et tests réels des fournisseurs externes. Aucun déploiement ni accès production.
