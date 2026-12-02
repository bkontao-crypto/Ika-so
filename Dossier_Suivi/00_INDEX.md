# Dossier_Suivi — index du suivi d'IKA SÔ

Créé le 15 novembre 2026. **Ce dossier ne duplique rien** : les documents de suivi existaient déjà dans `Important/` et `docs/`. Cet index dit où lire quoi, pour tout agent qui intervient sur le projet.

## Dernier audit actualisé
Le diagnostic le plus récent est `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md` (Phase 0, base GitHub du 02/12/2026). Le document `Important/AUDIT_INITIAL_IKA_SO.md` du 04/11/2026 reste l'historique de l'audit initial et ne doit plus être utilisé seul pour décrire l'état actuel.

## Où se trouve la vérité
| Besoin | Document |
|---|---|
| **Journal de suivi principal** (à réaliser / réalisé / vérifié / à faire / risques), le plus récent en premier | `Important/SUIVI.md` |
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

## Documents directeurs (hors dépôt)
Les instructions permanentes, l'« Ordonnance générale d'exécution » (3 novembre 2026) et le protocole opérationnel sont dans le projet Claude « Depot IKA SO » (documents `Memoire`). Ils font foi pour la vision et les règles de travail.

## Livrables de l'ordonnance (§ 27) — état au 15 novembre 2026
Présents : `AUDIT_INITIAL_IKA_SO`, `SPECIFICATION_SUPERADMIN`, `ARCHITECTURE_ANALYTICS`, `MODELE_DONNEES_ANALYTIQUES`, `CHANGELOG`.
Absents (à créer seulement quand utiles, sans doublon avec `SUIVI.md`) : `CATALOGUE_INDICATEURS`, `REGLES_METIER`, `SECURITE`, `PLAN_DE_TESTS`, `ROADMAP`, `SUIVI_DEVELOPPEMENT`. Pour `SUIVI_DEVELOPPEMENT`, c'est `Important/SUIVI.md` qui joue ce rôle.

## Règles rapides
- Chaque intervention effective met à jour `Important/SUIVI.md` (sans effacer l'historique) ; un test non exécuté est écrit « non exécuté ».
- Une branche par tâche, fusion dans `main` avec un commit de fusion (retour arrière : `git revert -m 1 <commit>`), jamais de push forcé.
- Décisions de droits, de modèle économique ou de règles de gestion : demandées au propriétaire (voir les DEC-xxx du classeur).
