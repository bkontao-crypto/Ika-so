# Carte de relais — IKA SÔ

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
