# Tâche courante — TASK-025 : clôture technique de l'audit des contrôles staff

- Date : 20/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de référence/intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `audit/task-025-technical-closure-2026-12-20`.
- Autorisation : EXEC-001 ACTIVE ; corrections réversibles, tests et documentation sur branche dédiée ; niveau A. Fusion réservée au propriétaire.
- Objectif immédiat : poursuivre la matrice route → délégation Owner → permission métier → garde service → effets SQL → audit ; compléter les tests HTTP réellement manquants et les cas de compte restreint/banni/MFA ; traiter la preuve de restauration uniquement sur une base PostgreSQL jetable identifiée.
- Priorité projet : développements et contrôles techniques d'abord. Les recettes visuelles et navigateur sont reportées à la phase finale, conformément à la nouvelle instruction du propriétaire.
- État : PR #339 fusionnée dans la branche de test ; CI PR réussie. PR #340 ouverte en brouillon pour compléter les refus des comptes staff restreints/bannis ; CI à contrôler.
- Garde-fous : aucun changement sur `main`, aucune fusion vers `main`, aucun déploiement, aucune opération Render/Neon/production, aucune lecture de secret, aucun paiement/SMS réel et aucune restauration sur production. Toute migration reste préparée/testée uniquement sur base jetable, avec rollback.

## Avancement du lot
- PR #339 — tests HTTP de GET/PUT `/staff/site-footer` — fusionnée dans la branche de test le 20/12/2026, merge commit `364d0c2bd2bd60bec1711ab87fb52d2b5de7786b` ; CI PR réussie sur test PostgreSQL, Docker et Service Worker. Le run post-fusion est encore en cours au dernier contrôle.
- PR #340 — refus des acteurs staff `RESTRICTED`/`BANNED` — ouverte en brouillon ; CI à contrôler.
- Tests locaux non exécutés dans cet environnement ; seules les conclusions CI explicitement vérifiées sont revendiquées.

## Contexte de reprise
- La recette navigateur TASK-015 est reportée, pas annulée.
- TASK-050 conserve des limites fonctionnelles ouvertes (ciblage, moteurs vidéo/carrousel/téléphone/WhatsApp et circuit commercial) ; ces éléments ne sont pas automatiquement inclus dans TASK-025.
- PR #266 est une PR de promotion vers `main`, ouverte et non fusionnée ; elle n'est ni modifiée ni fusionnée dans cette tâche.
- La branche de référence présente une divergence avec `main` (611 commits en avance, 11 en retard au contrôle du 20/12/2026) ; aucune resynchronisation destructive n'est autorisée dans ce lot.

## Dernière tâche clôturée — CORR-HEADER-FLICKER-001 / PR #337
- PR #337 — https://github.com/bkontao-crypto/Ika-so/pull/337.
- Correctif intégré sur la branche de référence ; CI finale #6128 réussie (PostgreSQL, Docker, Service Worker).
- Commit de fusion : `8c3f12685fff0ce2c3138faeab784bc171466484`.
- Aucun déploiement ni opération Render/Neon/production effectué.
