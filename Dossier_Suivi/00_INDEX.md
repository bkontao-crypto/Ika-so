# Dossier_Suivi — index du suivi d'IKA SÔ

Créé le 15 novembre 2026. **Ce dossier ne duplique rien** : les documents de suivi existaient déjà dans `Important/` et `docs/`. Cet index dit où lire quoi, pour tout agent qui intervient sur le projet.

## Dernier état vérifié
Le dernier état GitHub réconcilié est `main` au commit `87b726fbfdbcd1329a42e9112a0e01fb71dd944f` (12/12/2026). Le dernier audit de consolidation complet reste `AI_CONTROL/08_REPORTS/2026-12-06_AUDIT_CONSOLIDATION_IKA_SO.md`. La feuille de route `AI_CONTROL/08_REPORTS/2026-12-09_ROADMAP_PHASE0_ETAT_DES_LIEUX.md` est une mise à jour partielle, pas un remplacement de l'audit complet.

## Où se trouve la vérité
| Besoin | Document |
|---|---|
| **Pointeur de tâche courante et autorisation** | `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/09_DECISIONS/APPROVALS.md` |
| **Backlog canonique des tâches** | `AI_CONTROL/03_TASKS/TASK_BACKLOG.md` |
| **Relais opérationnel immédiat** | `AI_CONTROL/04_HANDOVER/LIVE.md` |
| **Journal de suivi principal** (historique des livraisons) | `Important/SUIVI.md` |
| Historique chronologique des exécutions | `SUIVI_EXECUTION.md` |
| Historique des versions | `Important/CHANGELOG.md`, `Important/SUIVI_EVOLUTION_IKA_SO.md` |
| **Registre des anomalies (BUG-xxx)**, décisions à arbitrer (DEC-xxx), fonctionnalités, tests, journal | `Important/IKA_SO_SUIVI_TRANSFORMATION_ET_RECETTE.xlsx` |
| Audit initial | `Important/AUDIT_INITIAL_IKA_SO.md` |
| Spécification du Super Administrateur | `Important/SPECIFICATION_SUPERADMIN.md` |
| Architecture et modèle de données analytiques | `Important/ARCHITECTURE_ANALYTICS.md`, `Important/MODELE_DONNEES_ANALYTIQUES.md` |
| Rôles, permissions, deux Superadmin, MFA | `Important/PLAN_ROLES_PERMISSIONS.md`, `docs/etape-1/MATRICE_DROITS.md` |
| Décisions techniques, exploitation | `docs/decisions.md`, `docs/exploitation.md` |
| Cartographie historique des routes et des rôles (11/11, à ne pas utiliser seule) | `docs/etape-0/CARTOGRAPHIE_ROUTES_API_ROLES.md` |
| Cartographie actuelle des routes staff (02/12, audit statique en cours) | `docs/etape-0/CARTOGRAPHIE_ROUTES_STAFF_ACTUALISEE_2026-12-02.md` |
| Matrice des 138 routes staff à garde déléguée (02/12) | `docs/etape-0/MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md` |
| Matrice des 77 routes staff à garde explicite (02/12) | `docs/etape-0/MATRICE_ROUTES_STAFF_GARDES_EXPLICITES_2026-12-02.md` |

## Documents directeurs fournis dans le projet (hors dépôt Git)
- `IKA_SO_Ordonnances_Consolidees_Version_1.pdf` — version 1.0 du 03/11/2026 : référentiel fonctionnel et métier, audit initial, sécurité, phasage, critères d'acceptation et documentation des livraisons. Il prescrit de réutiliser l'existant, de préserver les données et de ne pas engager de changement structurel avant diagnostic et autorisation.
- `directive_imperiale_agent_ia.md` — protocole d'exécution autonome : consulter les suivis existants, éviter les doublons, vérifier réellement les changements et signaler précisément les limites.
Ces deux documents complètent les suivis Git sans créer de registre concurrent.

## Livrables de l'ordonnance (§ 27) — état au 15 novembre 2026
Présents : `AUDIT_INITIAL_IKA_SO`, `SPECIFICATION_SUPERADMIN`, `ARCHITECTURE_ANALYTICS`, `MODELE_DONNEES_ANALYTIQUES`, `CHANGELOG`.
Absents (à créer seulement quand utiles, sans doublon avec `SUIVI.md`) : `CATALOGUE_INDICATEURS`, `REGLES_METIER`, `SECURITE`, `PLAN_DE_TESTS`, `ROADMAP`, `SUIVI_DEVELOPPEMENT`. Pour `SUIVI_DEVELOPPEMENT`, c'est `Important/SUIVI.md` qui joue ce rôle.

## État courant au 10/12/2026
- TASK-036 à TASK-044 : les PR de code #220 à #228 sont fusionnées ; cela ne clôt pas les recettes non exécutées. PR #229 a déjà corrigé le suivi TASK-044.
- TASK-025 : toujours ouverte pour la matrice HTTP staff et les tests par rôle ; les PR #147/#148 sont fusionnées.
- TASK-030 : PR #189 fusionnée ; migration 133 non exécutée sur base réelle.
- TASK-015 : étapes 1 à 3 intégrées ; recette de l'étape 4 restante ; migration 112 non exécutée.
- TASK-016 : code fusionné ; recette fonctionnelle et migration 113 en base réelle non exécutées.
- Les tests visuels/mobile sont différés à la demande du propriétaire.

## Règles rapides
- Chaque intervention effective met à jour `Important/SUIVI.md` (sans effacer l'historique) ; un test non exécuté est écrit « non exécuté ».
- Une branche par tâche, fusion dans `main` avec un commit de fusion (retour arrière : `git revert -m 1 <commit>`), jamais de push forcé.
- Décisions de droits, de modèle économique ou de règles de gestion : demandées au propriétaire (voir les DEC-xxx du classeur).


## Mise à jour CI — PR documentaire #232 (10/12/2026)
- Ancien HEAD `de56ce6ac69c9a3c4898b9f5cff9564fb89bc64a` : run PR #4934 en échec à `stamp-sw:check` ; suite npm ignorée.
- Correction Service Worker intégrée à `main` par PR #235 ; CI push #4949 sur `1be86871c10f55ae66ff6fe24f6451d1644c5ed4` réussie (1 095/1 095).
- PR #232 fusionnée le 10/12/2026 à 21:50:48 UTC (commit `19fbb86261b628ffe84c06b3640fa1746f154b04`) ; l'ancien état « PR ouverte » est historique.


## Réconciliation du 12/12/2026 — TASK-049
- HEAD `main` après fusion PR #256 : `87b726fbfdbcd1329a42e9112a0e01fb71dd944f`.
- TASK-048 / PR #255 et TASK-047 / PR #254 : fusionnées ; CI post-fusion #48924883192 réussie (tests, Docker, Service Worker).
- PR #232 : fusionnée le 10/12/2026 ; elle n'est plus ouverte.
- Le rapport TASK-049 consolide les priorités et les anomalies du rapport propriétaire du 12/12. La Phase 0 déjà réalisée par TASK-034 n'est pas à recommencer.
- TASK-049 / PR #256 : fusionnée par le propriétaire ; CI post-fusion #48962221363 réussie sur main (tests PostgreSQL, Docker, Service Worker). La reprise active est TASK-025 sur une branche dédiée.
- Prochaine priorité proposée : poursuivre TASK-025 dans son périmètre autorisé ; aucune migration, fusion ou production n'est autorisée par cette recommandation.


## Reprise TASK-025 — 12/12/2026
- HEAD de référence : `87b726fbfdbcd1329a42e9112a0e01fb71dd944f` ; CI post-fusion #48962221363 réussie.
- Compteurs attendus par le test actuel : 226 routes runtime, 225 déclarations statiques, 123 gardes explicites, 102 contrôles service. Les matrices du 02/12 sont historiques et doivent être recalées sans effacer leur historique.
- Branche active : `audit/task-025-matrix-reconciliation-2026-12-12` ; fiche canonique : `AI_CONTROL/03_TASKS/TASK-025_AUDIT_SERVICES_STAFF.md`.
- Aucun test local ni contrôle exhaustif par rôle exécuté lors du recalage documentaire.
