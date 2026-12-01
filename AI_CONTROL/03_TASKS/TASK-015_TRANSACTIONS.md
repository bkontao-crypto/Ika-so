# TASK-015 — Dossiers de transactions immobilières

## Autorisation et décisions
- Développement initial autorisé le 01/12/2026 par : « Commencez le développement ».
- Étape 3 autorisée le 01/12/2026 par : « J'autorise l'étape 3 de TASK-015 : développe les interfaces agence, propriétaire et Owner Center, conformément aux règles métier et aux garde-fous existants. » (niveau A, sans migration).
- Payeur prévu : agence ou propriétaire (modèle A).
- Bénéficiaire prévu : IKA SÔ.
- Barème : PENDING ; aucun taux fixe ou pourcentage ne doit être inventé.
- Branche active : `feature/task-015-interfaces` (étape 3, créée depuis `main` après fusion de la PR n°97).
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
- Étape 2 : FUSIONNÉE — PR n°96 fusionnée par le propriétaire le 01/12/2026 à 16h39 UTC (commit `e22662d`) : migration additive 112, service, API, justificatifs privés, test PostgreSQL. CI `main` réussie (run 46693810043). Migration 112 non déployée.
- Étape 3 : EN COURS — interfaces participant propriétaire/agence et Owner Center ; intégration des routes existantes, confirmations, justificatifs, historique et navigation. Aucun changement de schéma ni de service financier.
- Étape 4 : À FAIRE — exécution CI, tests PostgreSQL, permissions, non-régression et recette visuelle clair/sombre/mobile.
- Étape 5 : FAIT — PR de phase 2 = PR n°96 (fusionnée).
- Correctif 01/12/2026 (branche `fix/task-015-test-nettoyage`, PR n°97 fusionnée, commit `6478d85c`) : `test/transactions-pg.test.js` échouait de façon intermittente (≈1 sur 5, « terminating connection due to administrator command ») car le `DROP DATABASE ... WITH (FORCE)` coupait une connexion encore en fermeture. Le nettoyage attend désormais la fermeture réelle et ne force qu'en dernier recours. Vérifié en bac à sable (PostgreSQL 16) : 20 lancements isolés sans échec ; `npm test` 819/819 sur base vide ; workflow GitHub n°1262 réussi ; aucune base temporaire restante.

## Étape 3 — périmètre d'interface commencé
- Branche : `feature/task-015-interfaces`.
- Espace participant : `public/js/pages/transactions.js`, route `#/transactions`, accès depuis le compte, déclaration à partir d'une annonce appartenant au compte, consultation, confirmation et dépôt/téléchargement des justificatifs privés.
- Owner Center : `public/js/owner/v-transactions.js`, entrée « Dossiers de transactions », rattachée au module `trust` et soumise au contrôle serveur `trust.proof_review`.
- Styles et cache : `public/css/transactions.css`, `public/index.html`, `public/sw.js` (précache des nouveaux assets et empreinte recalculée).
- Tests ajoutés : `test/transactions-ui-contract.test.js` ; `test/api-links.test.js` étendu aux routeurs participant et staff.
- Limite d'accès agence : le schéma et les services actuels exposent les dossiers au propriétaire de l'annonce et à la contrepartie ; aucun rattachement d'équipe d'agence n'est défini dans TASK-015. L'écran n'accorde donc aucun accès transversal aux dossiers des agents.
- PR n°98 ouverte en brouillon vers `main`. Le premier contrôle a signalé une erreur de syntaxe Owner Center, des conventions de marque et deux oublis de documentation/navigation ; ces corrections ont été appliquées. Le contrôle `stamp-sw:check` a ensuite signalé une empreinte périmée ; la version officielle attendue `ika-so-6c33a4da75` est maintenant appliquée. Nouvelle CI complète et recette navigateur en attente. Ne pas déclarer l'étape 3 terminée avant preuves.
- Limites fonctionnelles constatées sans modification de l'API : la création exige l'identifiant IKA SÔ de la contrepartie (aucun annuaire/recherche de contacts n'est exposé par TASK-015) ; aucune contrainte anti-doublon explicite n'a été relevée dans le schéma 112 ou le service ; aucun rattachement multi-agent d'agence n'est défini. Ces points nécessitent un cadrage et une autorisation distincts avant évolution serveur ou schéma.

## Interdictions
Aucune fusion par l'agent, aucun déploiement, aucune modification de production/Neon/Render, aucun paiement réel, aucune écriture financière, aucun retrait ni changement des interrupteurs TASK-014. Les retraits restent désactivés.


## État de la phase 2 — 01/12/2026
- Branche d'origine : `feature/task-015-persistence-api` (fusionnée par la PR n°96).
- Migration préparée : `migrations/112_transactions.sql`, après vérification de la migration 111 (`111_paydunya_payouts.sql`). Elle crée les tables des dossiers, de l'historique et des justificatifs ; elle n'a été exécutée sur aucune base.
- Service : `server/services/transactions.js` ; création à partir d'une annonce appartenant au déclarant, consultation par les deux parties, confirmations distinctes, pièces jointes PDF/images via `stored_files`, transitions réservées au personnel habilité.
- Routes : `server/routes/transactions.js`, montées dans `server/app.js`.
- Test d'intégration préparé : `test/transactions-pg.test.js` (PostgreSQL + Express).
- Commission : colonnes contraintes à PENDING, taux/montant NULL, due/payable false ; aucune écriture au journal financier ou portefeuille.
- Sauvegarde/restauration : l'utilisateur a confirmé l'avoir effectuée sur une base de test ; cette déclaration n'a pas été auditée indépendamment dans cette session. Cela n'autorise pas une migration réelle.
- Limites : tests non exécutés localement par cet agent ; aucune fusion, aucun déploiement, aucune opération Neon/Render/production.
