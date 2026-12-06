# TASK-032 — Sécurisation HTTP du callback de retrait PayDunya

Date : 06 décembre 2026.

## Objectif
Tester la route HTTP réelle `POST /api/webhooks/paydunya/payouts` avec PostgreSQL isolé et réseau fournisseur simulé. Le callback ne constitue jamais une preuve financière : le serveur doit interroger PayDunya avec le jeton conservé en base.

## Périmètre autorisé
- Tests HTTP via Express réel et appels HTTP locaux.
- PostgreSQL temporaire `DATABASE_URL_TEST`, créé et supprimé par le test.
- Simulation de `fetch` fournisseur ; aucune connexion PayDunya réelle.
- Aucune modification de production, migration, configuration Render/Neon, clé réelle ou transaction financière.
- Retraits maintenus désactivés.

## Tests ajoutés
Dans `test/payouts-pg.test.js`, extension du test d'intégration PostgreSQL existant :
1. Signature invalide : réponse HTTP 401 et aucun appel fournisseur.
2. Token inconnu avec signature valide : réponse HTTP 404 et aucun appel fournisseur.
3. Callback authentifié : le serveur interroge l'URL API PayDunya via le faux réseau.
4. Réponse fournisseur `pending` : la demande reste `APPROVED`, le statut fournisseur devient `PENDING`, aucune écriture `PAYOUT` ni écriture comptable supplémentaire.
5. Réseau fournisseur indisponible : réponse HTTP d'erreur, demande et statut inchangés, aucune écriture financière.

## Implémentation
- La route réelle est créée par `createApp` et écoutée sur un port local éphémère.
- Les données métier sont stockées dans une base PostgreSQL temporaire distincte.
- Le client PayDunya capture un `fetch` simulé à sa construction ; le `fetch` global est restauré avant les appels HTTP locaux.
- Les secrets de test sont factices et limités au processus de test.

## Validation
- Branche : `test/task-032-paydunya-payout-callback-http-2026-12-06`.
- Commit de code : `c42057f35538a4d2493a4221bc43c47eea94f6f2`.
- Tests locaux : non exécutés dans cet environnement.
- CI : en attente de la PR et du dernier HEAD.
- Statut : EN COURS ; ne pas déclarer TASK-032 terminée avant tests ciblés, suite complète et CI réussie.

## Exclusions et sécurité
Aucun appel fournisseur réel, paiement, versement, activation des retraits, changement de solde en production, déploiement, fusion ou opération Render/Neon. La fusion reste réservée au propriétaire.
