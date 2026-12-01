# Tâche en cours

- Statut : TASK-015 étape 3 EN COURS — étapes 1 (PR n°95), 2 (PR n°96) et correctif de test (PR n°97) fusionnés ; workflow GitHub n°1262 réussi pour la PR n°97.
- Branche active : `feature/task-015-interfaces`, créée depuis `main` après la fusion de la PR n°97.
- Périmètre autorisé : écrans propriétaire/agence participant et Owner Center ; intégration des routes existantes, confirmations, justificatifs privés, historique, tests et suivi documentaire.
- Changements commencés : `public/js/pages/transactions.js`, `public/js/owner/v-transactions.js`, navigation `public/js/app.js` / `public/js/components/chrome.js`, style `public/css/transactions.css`, précache et empreinte `public/sw.js`.
- PR n°98 ouverte en brouillon vers `main` ; tests ajoutés : `test/transactions-ui-contract.test.js` (contrat UI et vérification syntaxique) ; `test/api-links.test.js` étendu aux deux routeurs TASK-015. Les premiers contrôles ont identifié et fait corriger la syntaxe Owner Center, les conventions de marque, le sitemap et le chemin analytics ; le contrôle stamp-sw a ensuite fourni l'empreinte officielle `ika-so-6c33a4da75`, désormais appliquée. Nouvelle CI complète en attente.
- Accès agence : limité au compte directement propriétaire ou contrepartie ; aucun accès global aux dossiers de tous les agents sans rattachement d'équipe et permission dédiée.
- Garde-fou juridique : aucune commission calculée, exigible, inscrite au journal ou payable avant avis juridique professionnel au Mali et validation du barème.
- Exclusions : aucune fusion par l'agent, aucun déploiement, aucune migration ni opération Neon/Render/production ; aucun paiement réel, aucune écriture financière, aucun retrait ; retraits désactivés.
- Prochaine action : vérifier le diff, la correspondance API, le contrôle Service Worker et la CI complète ; terminer la recette de l'étape 3 avant de proposer l'étape 4.
