# Tâche courante — TASK-025 : audit des contrôles staff et matrice HTTP

- Date de reprise : 15/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Base de travail : commit `5d8d9b24455c00476ba76bff1d7eb270eab8d81e` de la branche de test.
- Branche dédiée : `audit/task-025-visits-http-coverage-2026-12-15`.
- Autorisation : EXEC-001 ACTIVE ; niveau A pour corrections réversibles, tests et documentation sur branche dédiée.
- Statut : EN COURS — tests HTTP ajoutés pour la délégation visits et le verrou SUPERADMIN des opérations de facturation des notifications.
- Un seul agent écrivain sur cette tâche.

## Périmètre
Comparer route staff → garde de route → délégation Owner → permission métier → garde du service → effet SQL → audit. Compléter les tests HTTP positifs/négatifs par rôle. Priorité : pièces privées, exports, sanctions, rôles, paiements, MFA, comptes restreints/bannis et sauvegarde/restauration sur PostgreSQL jetable.

## État vérifié sur la branche de test
- `test/staff-routes-guard.test.js` attend 230 routes runtime, 229 déclarations statiques, 127 gardes explicites et 102 contrôles délégués au service.
- `test/p0-security-http.test.js` couvre déjà les comptes, rôles, délégations, permissions, documents privés, exports, paiements et modules sensibles.
- Le parcours `POST /staff/owner/visits/:id/status` possède déjà la garde `requireOwnerModule("visits")`, mais ne disposait pas d'un scénario HTTP dédié par rôle ; un test ciblé vient d'être ajouté.

## Étapes
- [x] Lire les consignes, l'état des branches, les PR et l'autorisation EXEC-001.
- [x] Vérifier les scénarios HTTP existants pour éviter les doublons.
- [x] Ajouter la couverture USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation visits et SUPERADMIN.
- [x] Ajouter les refus ADMIN pour lecture/paramétrage/crédit/rapprochement du portefeuille notifications.
- [ ] Vérifier la CI sur le HEAD de la PR.
- [ ] Poursuivre la matrice HTTP des routes sensibles restantes et la preuve de restauration sur base jetable.

## Exclusions
Aucune fusion par l'agent, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret lu, aucun paiement ou message réel, aucune restauration en production. La PR #266 vers `main` reste hors intervention.
