# Tâche courante — CORR-TASK015-OPEN-CASE-001 : bouton « Ouvrir le dossier » des transactions

- Date : 17/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de base vérifié `2b942655b6e49807b08d4d2be3e51418538250a8`.
- Branche de travail : `fix/task-015-open-transaction-case-button-2026-12-17`.
- Autorisation : accord explicite du propriétaire le 17/12/2026 : « diagnostiquer et corriger ce bouton, puis à soumettre une PR ». Niveau A ; ouverture de PR et suivi CI autorisés, fusion réservée au propriétaire.
- Objectif : rendre fiable le bouton « Ouvrir le dossier » des cartes de transactions immobilières dans `public/js/pages/transactions.js`.
- Diagnostic vérifié dans le code : le défilement `detail.scrollIntoView(...)` était exécuté avant le bloc `try`. Une exception de compatibilité navigateur/WebView interrompait donc l'ouverture avant l'appel GET et échappait au message d'erreur prévu. Le test PostgreSQL vérifiait le refus d'un tiers mais ne vérifiait pas l'ouverture réussie par les deux participants.
- Modifications : le défilement est désormais facultatif et protégé ; le bouton expose son état d'ouverture, est temporairement désactivé pendant la requête, et les erreurs proposent une nouvelle tentative ; le panneau de détail a un identifiant et une région de statut ; l'empreinte générée de `public/sw.js` a été actualisée après le contrôle CI Service Worker.
- Tests ajoutés : ouverture GET réussie du dossier par le propriétaire et la contrepartie dans `test/transactions-pg.test.js` ; contrat UI du bouton et de son lien vers le panneau dans `test/transactions-ui-contract.test.js` ; `public/sw.js` : seule la constante VERSION générée a été mise à jour.
- Migrations : aucune. Données, API métier, permissions, règles de commission et paiement inchangés.
- Exclusions : aucune modification de `main`, aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement réel.
- Tests locaux : non exécutés par l'agent ; CI à contrôler sur le HEAD final de la PR.
- PR #330 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` ; HEAD initial `cd6d32acb688b1224994d3eccef8b6c0dddab557`. Le premier contrôle CI sur le HEAD initial a signalé une empreinte Service Worker périmée (`ika-so-d45e6f5812`, attendue `ika-so-a7840f1e73`) ; Docker a réussi et les tests PostgreSQL étaient encore en cours. L'empreinte a été régénérée ; CI à relancer/vérifier sur le HEAD courant.
- Prochaine action : vérifier les jobs CI sur le dernier HEAD, corriger tout échec dans cette branche et ne pas fusionner.
