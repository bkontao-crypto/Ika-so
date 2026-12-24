# TASK-015 — Dossiers de transactions immobilières

## Autorisation et décisions
- Développement initial autorisé le 01/12/2026 par : « Commencez le développement ».
- Étape 3 autorisée le 01/12/2026 par : « J'autorise l'étape 3 de TASK-015 : développe les interfaces agence, propriétaire et Owner Center, conformément aux règles métier et aux garde-fous existants. » (niveau A, sans migration).
- Payeur prévu : agence ou propriétaire (modèle A).
- Bénéficiaire prévu : IKA SÔ.
- Barème : PENDING ; aucun taux fixe ou pourcentage ne doit être inventé.
- Étape 3 : PR n°98 fusionnée par le propriétaire le 01/12/2026 à 18:38 UTC dans `main`, commit `3d4a2ffb5b3f84d812ae42dba618f1875887b497`.
- Niveau C pour toute migration ; fusion réservée au propriétaire. La fusion de la PR n°98 a été effectuée par le propriétaire, pas par l'agent.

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
- Étape 2 : FUSIONNÉE — PR n°96 fusionnée par le propriétaire le 01/12/2026 à 16h39 UTC (commit `e22662d`) : migration additive 112, service, API, justificatifs privés, test PostgreSQL. CI `main` réussie (run 46693810043). Migration 112 non déployée/exécutée sur une base réelle.
- Étape 3 : CODE FUSIONNÉ — interfaces participant et Owner Center intégrées par PR n°98 (commit de fusion `3d4a2ffb5b3f84d812ae42dba618f1875887b497`). CI PR n°98 workflow n°1338 réussie ; CI post-fusion `main` workflow n°1339 réussie, incluant `stamp-sw:check` et `npm test`. Recette visuelle navigateur non effectuée ; ne pas déclarer l'étape validée.
- Étape 4 : À FAIRE — recette navigateur clair/sombre/mobile, vérification des permissions participant/staff, justificatifs privés, confirmations, historique, non-régression et contrôle final des accès.
- Étape 5 : FAIT — PR de phase 2 = PR n°96 (fusionnée).

## Correctif du test PostgreSQL — 01/12/2026
- PR n°97 fusionnée, commit `6478d85c` : le nettoyage attend désormais la fermeture réelle et ne force qu'en dernier recours.
- Vérifié en bac à sable PostgreSQL 16 : 20 lancements isolés sans échec ; `npm test` 819/819 sur base vide ; workflow GitHub n°1262 réussi ; aucune base temporaire restante.

## Étape 3 — contenu livré dans le code
- Espace participant : `public/js/pages/transactions.js`, route `#/transactions`, accès depuis le compte, déclaration à partir d'une annonce appartenant au compte, consultation, confirmation et dépôt/téléchargement des justificatifs privés.
- Owner Center : `public/js/owner/v-transactions.js`, entrée « Dossiers de transactions », rattachée au module `trust` et soumise au contrôle serveur `trust.proof_review`.
- Styles et cache : `public/css/transactions.css`, `public/index.html`, `public/sw.js` (précache des nouveaux assets et empreinte officielle `ika-so-6c33a4da75`).
- Tests ajoutés : `test/transactions-ui-contract.test.js` ; `test/api-links.test.js` étendu aux routeurs participant et staff.
- Limite d'accès agence : le schéma et les services actuels exposent les dossiers au propriétaire de l'annonce et à la contrepartie ; aucun rattachement d'équipe d'agence n'est défini dans TASK-015. L'écran n'accorde donc aucun accès transversal aux dossiers des agents.
- Limites fonctionnelles constatées sans modification de l'API : la création exige l'identifiant IKA SÔ de la contrepartie (aucun annuaire/recherche de contacts n'est exposé par TASK-015) ; aucune contrainte anti-doublon explicite n'a été relevée dans le schéma 112 ou le service ; aucun rattachement multi-agent d'agence n'est défini. Ces points nécessitent un cadrage et une autorisation distincts avant évolution serveur ou schéma.

## État de la phase 2 — 01/12/2026
- Branche d'origine : `feature/task-015-persistence-api` (fusionnée par la PR n°96).
- Migration préparée : `migrations/112_transactions.sql`, après vérification de la migration 111 (`111_paydunya_payouts.sql`). Elle crée les tables des dossiers, de l'historique et des justificatifs ; elle n'a été exécutée sur aucune base.
- Service : `server/services/transactions.js` ; création à partir d'une annonce appartenant au déclarant, consultation par les deux parties, confirmations distinctes, pièces jointes PDF/images via `stored_files`, transitions réservées au personnel habilité.
- Routes : `server/routes/transactions.js`, montées dans `server/app.js`.
- Test d'intégration préparé : `test/transactions-pg.test.js` (PostgreSQL + Express).
- Commission : colonnes contraintes à PENDING, taux/montant NULL, due/payable false ; aucune écriture au journal financier ou portefeuille.
- Sauvegarde/restauration : l'utilisateur a confirmé l'avoir effectuée sur une base de test ; cette déclaration n'a pas été auditée indépendamment dans cette session. Cela n'autorise pas une migration réelle.
- Limites : aucun déploiement de la migration, aucune opération Neon/Render/production ; aucune recette navigateur complète de l'étape 3.

## Recette automatisée isolée TASK-015 — 01/12/2026
- Environnement : GitHub Actions, service PostgreSQL 16 temporaire (DATABASE_URL_TEST) ; le test test/transactions-pg.test.js crée une base dédiée au processus, exécute les migrations uniquement dans cette base, puis la supprime dans son bloc de nettoyage.
- Résultat : workflow #1351 (push) et workflow #1352 (pull_request) réussis ; npm ci, npm run stamp-sw:check et npm test réussis. Rapport TAP : 822 réussites, 0 échec, 0 test ignoré.
- Sous-test TASK-015 : « création, confirmations, preuve privée, validation staff et commission bloquée » réussi (test #784).
- Contrôles négatifs ajoutés : utilisateur ordinaire refusé sur les routes staff (403) ; annonce appartenant à un tiers refusée (403) ; type incohérent et montant nul refusés (400) ; fichier texte refusé ; après validation, confirmation et ajout de justificatif refusés côté serveur.
- Contrôles positifs : création du dossier, deux confirmations, dépôt et téléchargement PDF par une partie, accès extérieur au justificatif refusé, validation staff avec référence contractuelle, historique conservé.
- Garde-fou financier : commission PENDING, taux/montant NULL, due/payable false ; nombre d'écritures de ika_financial_entries inchangé.
- Revue statique interface : route participant déclarée dans app.js, feuille CSS chargée par index.html, point de rupture responsive à 700 px, grilles repliées sur mobile, entrée Owner Center présente et rattachée au module trust. Ceci n'est pas une recette visuelle rendue.
- Limite de vérification : aucun navigateur graphique/Playwright n'est disponible dans cet environnement de travail ; l'affichage réel ordinateur/mobile et le thème sombre ne sont donc pas certifiés. Recette visuelle à effectuer séparément avant clôture de TASK-015.
- Sécurité environnement : aucune connexion à Render/Neon de production, aucun déploiement, aucune migration sur base réelle, aucune donnée réelle utilisée.
- PR de renforcement des tests : PR #100 (tests + synchronisation de suivi), en attente de revue/fusion par le propriétaire.


## Renforcement fonctionnel — 24/12/2026
- Autorisation du propriétaire : « continuez », en réponse à la demande de poursuivre les corrections fonctionnelles TASK-015 sans migration, notamment l'historisation des confirmations et les contrôles anti-doublons serveur.
- PR #361 : https://github.com/bkontao-crypto/Ika-so/pull/361 — ouverte, non fusionnée.
- Branche : `fix/task-015-confirmation-history-dedup-2026-12-24`, basée sur `main` au commit `2c87d8dffce636503db553fa5897d5dc53511596`.
- Changements : verrouillage de l'annonce pendant la création ; refus HTTP 409 d'un dossier non annulé existant pour la même annonce et la même contrepartie ; journalisation des confirmations avec acteur et statut inchangé ; répétition d'une confirmation sans doublon d'historique.
- Test PostgreSQL étendu pour deux créations simultanées, les confirmations des deux parties et l'idempotence.
- Aucun schéma, migration, journal financier, commission, permission, environnement Neon/Render ou production modifié.
- CI sur le HEAD final `636175713bfe15f4c852cdc6aa3f506b0957ee86` : en cours au moment de la mise à jour ; aucun résultat final revendiqué.
- Fusion réservée au propriétaire. Recette visuelle et permissions transversales d'agence non incluses dans cette correction.
