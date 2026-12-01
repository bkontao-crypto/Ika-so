# Carte de relais

- Statut : TASK-015 phase 2 EN COURS sur `feature/task-015-persistence-api`.
- Étape 1 : PR n°95 fusionnée ; règles pures et tests ajoutés dans `server/lib/transaction-rules.js` et `test/transaction-rules.test.js` ; CI après fusion vérifiée (workflow 46665181360).
- Phase 2 préparée :
  - `migrations/112_transactions.sql` : tables dossiers, historique, justificatifs ; additive, non exécutée.
  - `server/services/transactions.js` : création liée à l'annonce, accès des parties, confirmations, justificatifs, transitions du personnel.
  - `server/routes/transactions.js` : API authentifiée, téléchargement privé et file de traitement du personnel.
  - `server/services/index.js` et `server/app.js` : branchement du service et des routes.
  - `test/transactions-pg.test.js` : test d'intégration PostgreSQL/Express préparé.
- Stockage : réutilisation de `stored_files` déjà présent, avec accès documentaire via route authentifiée ; pas de fichier public.
- Commission : PENDING, taux/montant NULL, due/payable false ; aucun lien vers le journal financier ou les portefeuilles.
- Sauvegarde/restauration : utilisateur confirme l'avoir réalisée sur une base jetable ; preuve non auditée indépendamment dans cette session.
- Tests phase 2 : non exécutés localement ; CI à lancer sur la PR.
- À faire : revue de sécurité et cohérence, CI, corrections, puis phase interfaces si autorisée.
- Interdictions : ne pas exécuter migration 112, ne pas toucher Neon/Render/production, ne pas fusionner, ne pas déployer, ne pas activer les retraits, ne créer aucune commission.
