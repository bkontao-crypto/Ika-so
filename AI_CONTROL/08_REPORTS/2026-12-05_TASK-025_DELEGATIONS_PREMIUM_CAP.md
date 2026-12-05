# TASK-025 — Plafond de délégations des comptes Premium

Date : 5 décembre 2026
Branche : `feature/delegations-premium-plafond-reconciled-2026-12-05`
Base : `main` au commit `ca4953d36dc5db835cdac645184082de4abb3594`

## Correctif
- Plafond de 10 invitations d'équipe en attente ou acceptées pour un compte Premium actif.
- Les comptes non Premium ne sont pas plafonnés.
- Une invitation acceptée reste comptée ; refus, annulation ou retrait libère une place.
- Verrou consultatif PostgreSQL par demandeur pour éviter deux insertions simultanées au-delà du plafond.
- Erreur SQLSTATE `IK010` convertie en réponse métier HTTP 409, avec un message explicite.
- Test PostgreSQL réel, limité à `DATABASE_URL_TEST` et à une base dont le nom contient « test ».

## Collision résolue
La branche historique utilisait la migration 096, déjà occupée dans main par `096_visites_reporter_archive.sql`. Le correctif est renuméroté en migration 124 ; le rollback retire aussi son entrée de `_migrations`.

## Limites
- CI à exécuter sur cette branche réconciliée.
- Aucun déploiement, aucune migration sur une base réelle, aucun accès Render/Neon/production.
