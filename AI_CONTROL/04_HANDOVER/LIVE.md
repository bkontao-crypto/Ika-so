# Carte de relais — IKA SÔ

## Mission active — TASK-025 / audit des services et délégations staff (03/12/2026)
- Branche active : `audit/task-025-batch-4-2026-12-03`, basée sur le commit de fusion PR #143 `37c987e2030bfb2829fc3b824f9a8af9f8830688`.
- PR #141 (lot 1), PR #142 (lot 2) et PR #143 (lot 3) sont fusionnées dans main par le propriétaire.
- Lot 1 : création des quartiers en transaction atomique ; six routes partenaires protégées par le module Owner `partners` et la permission `contenu.gerer`.
- Lot 2 : modération des avis atomique ; avis inexistant refusé en 404 ; mise à jour, rejet des signalements et audit dans une transaction.
- Lot 3 : diffusion des notifications — liste blanche stricte `ALL`, `STAFF`, `AGENCIES`, refus HTTP 400 des cibles invalides avant accès DB ; permission `owner.stats` obligatoire.
- CI lot 3 : workflow #3163, job #144605576884 — npm ci, stamp-sw:check et npm test réussis.
- Inventaire : 216 endpoints runtime / 215 déclarations statiques ; 119 gardes explicites / 96 déclarations avec contrôle délégué au service.
- Périmètre restant : revue individuelle des 96 déclarations, tests HTTP positifs/négatifs des 216 endpoints par rôle et délégation, contrôle de l'isolation des données ; sauvegarde/restauration, MFA opérationnelle et recette navigateur/Android non validées.
- Autorisation EXEC-001 : corrections réversibles, tests et documentation sur branche dédiée uniquement. Pas de merge, déploiement, migration réelle, accès Render/Neon/production ni consultation de secrets. Le propriétaire garde les actions de livraison.
- Prochaine étape : poursuivre par les services de sauvegarde/restauration et notifications/newsletters, puis les routes restantes et leur couverture HTTP.

---


## Mission active — TASK-025 / audit des services et délégations staff (03/12/2026)
- Branche active : `audit/task-025-batch-2-2026-12-03`, créée depuis `main` au commit `91179fbe5aa92f435deef46b8eb39b253f3585be`.
- Autorisation EXEC-001 active : corrections réversibles, tests et documentation sur branche dédiée ; aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret.
- PR #140 / TASK-024 et PR #141 / TASK-025 lot 1 sont fusionnées par le propriétaire. PR #141 merge commit : `91179fbe5aa92f435deef46b8eb39b253f3585be`.
- Inventaire : 216 endpoints runtime, 215 déclarations statiques ; 119 gardes explicites et 96 déclarations contrôlées au niveau service.
- Lot 1 fusionné : quartiers en transaction atomique ; six routes partenaires protégées par le module Owner `partners` et la permission métier `contenu.gerer`.
- Lot 2 sur la branche active : `reviews.hide` et `reviews.dismissReports` sont transactionnels ; avis inexistant refusé en 404 ; audit écrit dans la même transaction.
- Tests lot 2 : run #3152 sur HEAD `26d58d12108d3db9b2be648c5ce81762975e5425` — 919 réussis, 0 échec, 0 ignoré ; `npm ci` et `stamp-sw:check` réussis.
- Services revus dans ce lot : geo, advertiser-center, reviews, alerts, site-header, home-forms, homepage-settings, owner-delegations, permission-grants, rule-exceptions.
- Suite : audit des routes restantes, matrice HTTP par rôle et mise à jour du rapport Phase 0 ; ouvrir une PR brouillon après CI documentaire. Le propriétaire garde fusion et déploiement.


## TASK-025 — lot sauvegardes / identifiants PostgreSQL (03/12/2026)
- Branche de travail : `audit/task-025-backup-credentials-2026-12-03`.
- Correction préparée : les scripts externes `scripts/backup.sh` et `scripts/restore-check.sh` ne passent plus l'URL PostgreSQL (avec mot de passe) dans les arguments des outils système ; les paramètres de connexion sont chargés dans les variables libpq et l'URL est retirée de l'environnement après extraction.
- Test de régression ajouté pour vérifier l'absence du mot de passe et de l'hôte dans les arguments des commandes simulées.
- CI en attente de validation. Les scripts n'ont pas été exécutés sur une base réelle ; aucune connexion de production n'a été effectuée.
- Étape restante : vérifier les tests CI, puis poursuivre la revue des volumes restaurés et des autres flux de sauvegarde.


## Mise à jour de relais — sauvegardes et restauration (03/12/2026)
- PR #145 fusionnée par le propriétaire : merge commit `78d6c43d03487b2a104f5424c72bbbb9cd14eb8b`.
- Validation sur le HEAD PR #145 et sur le commit de fusion : `npm ci`, `stamp-sw:check` et `npm test` réussis ; 923 tests, 0 échec.
- Nouvelle anomalie trouvée en revue : les variables PG* restaient présentes dans l'environnement des utilitaires de chiffrement/vérification de restauration.
- Correction en cours : branche `audit/task-025-restore-env-isolation-2026-12-03`, PR #146 en brouillon. CI push et pull_request en cours au dernier contrôle.
- Aucun test de restauration réelle, aucun accès base de production, aucun secret consulté, aucun déploiement effectué.
- Prochaine étape : confirmer les deux CI de la PR #146, puis poursuivre l'audit des sauvegardes et contrôles de volumes métier sur une instance jetable uniquement après autorisation adaptée.
