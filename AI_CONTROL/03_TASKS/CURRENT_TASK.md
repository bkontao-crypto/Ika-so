# Tâche courante — TASK-025 : audit des contrôles staff et matrice HTTP

- Date de reprise : 12/12/2026.
- Base : main au commit 87b726fbfdbcd1329a42e9112a0e01fb71dd944f.
- Autorisation : EXEC-001 ACTIVE ; programme complet progressif, préproduction isolée, livraison GitHub.
- Niveau : A pour audit, tests réversibles et documentation sur branche dédiée ; fusion réservée au propriétaire.
- Branche : audit/task-025-matrix-reconciliation-2026-12-12.
- Statut : EN COURS — CI post-fusion #256 vérifiée ; compteurs recalés ; matrice HTTP exhaustive encore à réaliser.
- Référence : AI_CONTROL/03_TASKS/TASK-025_AUDIT_SERVICES_STAFF.md.

## Périmètre actif
Comparer route staff → garde de route → délégation Owner → permission métier → garde du service → effet SQL → audit. Étendre les tests HTTP positifs/négatifs par rôle. Priorité : pièces privées, exports, sanctions, rôles, paiements, MFA, comptes restreints/bannis, journaux et isolation des données.

## Base technique vérifiée
Le test test/staff-routes-guard.test.js sur le HEAD de référence affirme :
- 226 routes staff runtime ;
- 225 blocs de déclaration statiques ;
- 123 gardes explicites ;
- 102 blocs classés comme protégés au niveau service.

Le test vérifie aussi le refus sans connexion (401) pour les routes runtime. Son contrôle statique et ses services simulés ne constituent pas une certification HTTP exhaustive des rôles ni des effets SQL.

## Exclusions
Aucune fusion par l'agent, aucun déploiement, aucune migration exécutée sur une base réelle, aucun accès ou changement Render/Neon/production, aucun secret lu ou affiché, aucun paiement/e-mail/SMS/message réel, aucune restauration en production. Les essais de sauvegarde/restauration restent limités à une base jetable identifiée.

## Prochaine action exacte
Construire la matrice de couverture HTTP à partir des 225 déclarations actuelles, rapprocher les tests existants, puis ajouter les scénarios manquants par lots sensibles. Ouvrir une PR brouillon et vérifier sa CI ; le propriétaire garde la fusion.
