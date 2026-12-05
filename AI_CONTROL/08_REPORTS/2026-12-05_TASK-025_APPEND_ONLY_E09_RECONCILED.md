# TASK-025 — Protection append-only du journal E09

Date : 5 décembre 2026
Branche : `fix/task-025-e09-append-only-reconciled-2026-12-05`
Base : `main` au moment de la création de la branche

## Constat
La migration 061 crée `ika_moderation_audit`, mais ne garantit pas au niveau PostgreSQL l'interdiction de UPDATE, DELETE et TRUNCATE.

## Correctif repris proprement depuis main
- Migration additive 132 : trigger ligne contre UPDATE/DELETE et trigger instruction contre TRUNCATE.
- INSERT reste autorisé.
- Test PostgreSQL dédié : insertion, vérification du refus des trois opérations destructrices, conservation de la ligne.
- Le test exige `DATABASE_URL_TEST` et refuse une base dont le nom ne contient pas « test ».
- Rollback limité au retrait des triggers et de la fonction ; aucune suppression de la table ni des événements.

## Régularisation
- Cette branche est reconstruite depuis le `main` courant pour éviter les conflits des documents partagés.
- Aucun changement n'est apporté à `CURRENT_TASK.md`, `LIVE.md` ou `Important/SUIVI.md` depuis cette branche : ces fichiers seront synchronisés une seule fois dans un lot documentaire central.
- La migration 132 n'existait pas sur `main` lors du contrôle initial ; la CI doit encore vérifier l'absence de collision avec toute autre migration et exécuter le test.

## Sécurité
- Aucun accès Render/Neon/production.
- Aucune migration réelle, aucun déploiement, aucune fusion dans main.
- Le test ne s'exécute qu'avec une base de test explicitement fournie.
