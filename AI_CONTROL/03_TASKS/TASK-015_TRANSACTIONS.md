# TASK-015 — Dossiers de transactions immobilières

## Autorisation et décisions
- Développement autorisé le 01/12/2026 par : « Commencez le développement ».
- Payeur prévu : agence ou propriétaire (modèle A).
- Bénéficiaire prévu : IKA SÔ.
- Barème : PENDING ; aucun taux fixe ou pourcentage ne doit être inventé.
- Branche active : `feature/task-015-persistence-api` (phase 2).
- Niveau C pour toute migration ; fusion réservée au propriétaire.

## Périmètre
1. Dossiers de location et de vente rattachés à l'annonce d'origine.
2. Parties identifiées : propriétaire/vendeur, locataire/acheteur, agence éventuelle et apporteur éventuel.
3. Montants déclarés, devise et date déclarée de conclusion.
4. Statuts de vérification, justificatifs et historique des décisions.
5. Règles anti-doublon, permissions, accès privé et audit.
6. Préparation de la commission sans l'activer.

## Garde-fou juridique impératif
Le document `docs/juridique/note-cadre-juridique-mali.md` décrit IKA SÔ comme plateforme d'annonces et interdit actuellement les commissions sur transaction, séquestres et acomptes sans avis juridique préalable. En conséquence, ce lot peut développer le suivi des transactions, mais aucune commission ne sera calculée, considérée exigible, inscrite dans `ika_financial_entries`, portée au portefeuille ou payable avant validation écrite d'un professionnel compétent au Mali et décision explicite du propriétaire.

## Barème
- `status = PENDING`.
- `rate = null`, `amount = null`.
- Le payeur prévu est l'agence ou le propriétaire ; il ne s'agit pas encore d'une dette.
- Les exemples chiffrés du cahier d'ordonnance sont indicatifs et ne constituent pas des taux validés.

## Statuts de transaction
Les statuts du cahier d'ordonnance sont conservés pour le suivi (déclarée, en vérification, en attente de justificatif, validée, contestée, annulée). Les statuts « commission exigible » et « commission réglée » restent inaccessibles tant que le verrou juridique est actif.

## Étapes
- Étape 1 : TERMINÉE — règles métier pures et tests dans PR n°95, fusionnée par le propriétaire ; CI après fusion vérifiée (workflow 46665181360).
- Étape 2 : EN COURS — migration additive 112, service PostgreSQL, API participants/personnel, confirmations bilatérales, justificatifs privés et test d'intégration PostgreSQL préparés sur `feature/task-015-persistence-api`. Migration non exécutée.
- Étape 3 : À FAIRE — interfaces agence/propriétaire et Owner Center.
- Étape 4 : À FAIRE — exécution CI, tests PostgreSQL, permissions, non-régression et recette visuelle clair/sombre/mobile.
- Étape 5 : À FAIRE — PR de phase 2 ; fusion réservée au propriétaire.

## Interdictions
Aucune fusion par l'agent, aucun déploiement, aucune modification de production/Neon/Render, aucun paiement réel, aucune écriture financière, aucun retrait ni changement des interrupteurs TASK-014. Les retraits restent désactivés.


## État de la phase 2 — 01/12/2026
- Branche active : `feature/task-015-persistence-api`.
- Migration préparée : `migrations/112_transactions.sql`, après vérification de la migration 111 (`111_paydunya_payouts.sql`). Elle crée les tables des dossiers, de l'historique et des justificatifs ; elle n'a été exécutée sur aucune base.
- Service : `server/services/transactions.js` ; création à partir d'une annonce appartenant au déclarant, consultation par les deux parties, confirmations distinctes, pièces jointes PDF/images via `stored_files`, transitions réservées au personnel habilité.
- Routes : `server/routes/transactions.js`, montées dans `server/app.js`.
- Test d'intégration préparé : `test/transactions-pg.test.js` (PostgreSQL + Express).
- Commission : colonnes contraintes à PENDING, taux/montant NULL, due/payable false ; aucune écriture au journal financier ou portefeuille.
- Sauvegarde/restauration : l'utilisateur a confirmé l'avoir effectuée sur une base de test ; cette déclaration n'a pas été auditée indépendamment dans cette session. Cela n'autorise pas une migration réelle.
- Limites : tests non exécutés localement par cet agent ; aucune fusion, aucun déploiement, aucune opération Neon/Render/production.
