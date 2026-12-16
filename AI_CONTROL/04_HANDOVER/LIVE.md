# Relais IKA SÔ — 16/12/2026 — TASK-025

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé après PR #318 : `47c9ab80d8bc1fba03a38a240a0e7d86aa4ea416`.
- PR #311 à #318 fusionnées par le propriétaire ; PR #266 reste ouverte vers `main`, hors périmètre.
- CI PR #318, run `49704148317` : tests unitaires + intégration PostgreSQL, Docker et Service Worker réussis.
- Couverture TASK-025 déjà intégrée : pièces privées, délégations, rôles/sanctions, commissions, retraits, reset-link, permissions individuelles, offres/tarifs, rapprochement/remboursement des paiements et facturation des notifications.
- Nouvelle lacune examinée : commandes du Monetization Manager. Le service `server/services/monetization.js` exige `economie.modules` pour overview, réglage global, module, catégorie, pays et simulation. `ECONOMY_PERMISSIONS` et `NON_DELEGABLE` déclarent ce droit SUPERADMIN-only/non délégable. Le test PostgreSQL `test/monetisation-pg.test.js` couvre déjà une partie du parcours réel, mais la matrice HTTP dédiée des rôles et délégations manquait dans `test/p0-security-http.test.js`.
- Étape en cours : branche dédiée `test/task-025-monetization-manager-http-2026-12-16`, basée sur le HEAD d’intégration ci-dessus. Ajout d'un test HTTP couvrant les six routes de configuration/simulation ; refus USER, MODERATOR, ADMIN, ADMIN avec tentative d'octroi individuel et ADMIN délégué `payments`, accès SUPERADMIN ; vérification qu'aucun service n'est atteint après refus.
- Fichiers prévus dans la PR : `test/p0-security-http.test.js`, `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/04_HANDOVER/LIVE.md`, `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- PR #319 ouverte vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/319. Run push `49705291476` lancé sur le commit de test initial ; les mises à jour de suivi ont ensuite créé de nouveaux commits et la CI du HEAD final doit être contrôlée. Tests locaux non exécutés par cet agent.
- Portée : tests et suivi uniquement ; aucun code métier, permission, migration, donnée, réglage de monétisation, activation commerciale, achat/paiement, Neon/Render/production ou déploiement modifié.
- Matrice TASK-025 toujours incomplète. Restauration PostgreSQL toujours en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Un seul agent écrivain sur la tâche. Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel. Aucun travail sur `main`.
