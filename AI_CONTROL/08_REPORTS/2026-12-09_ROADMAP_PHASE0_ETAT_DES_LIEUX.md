# FEUILLE DE ROUTE D'EXÉCUTION — PHASE 0 : ÉTAT DES LIEUX

- Date : 9 décembre 2026
- Base : `main`, commit `5cab3433038c5a1c2b37f80ab50015a01b8effd3` (fusion PR #217)
- Branche de travail : `audit/roadmap-phase0-2026-12-09`
- Nature : lecture seule du dépôt via GitHub, depuis un chat sans exécution de code. Aucun test lancé, aucune base, aucun Render/Neon, aucune migration, aucun déploiement.
- Statut : **PARTIELLE**

## 1. Éléments examinés
`AGENTS.md`, `ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` (skill OWNER GUARDIAN), `Dossier_Suivi/00_INDEX.md`, `LIVE.md`, `CURRENT_TASK.md`, `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md` (annexes jusqu'au 05/12), `server/routes/seo.js`, `public/downloads/`, `test/p0-security-http.test.js`.

## 2. Non examinés (à faire)
- Rapport d'audit n° 1 et complément du 9 décembre (non présents dans le dépôt lu ; à fournir par le propriétaire).
- `ETAT_REPRISE_AGENT.md`, `Important/SUIVI.md`, branches existantes, workflows CI actuels.
- Anomalies catégories maison/terrain, surfaces 13 m² et 15 m², carte absente, tests OTP et adaptateurs de paiement depuis le 02/12.

## 3. Tableau des anomalies

| ID | Phase | Sujet | Priorité | Statut | Preuve / limite |
|---|---|---|---|---|---|
| P0-19 | 1 | Accès MODERATOR à Premium, Badge Étoile, hub des demandes | P0 | FIXED (code) | Gardes présentes ; `test/p0-security-http.test.js` sur `main` ; CI du 02/12 : 856 à 861 tests verts. Non relancé ici. |
| P0-FIN | 1 / 5 | Droits financiers non délégables (Option A), migration 117 | P0 | FIXED (code) | Migration et tests PostgreSQL en CI. Exécution de la migration sur une base réelle : NOT TESTED. Matrice action par action à compléter. |
| P0-04 | 1 | SUPERADMIN sans emplacement | P0 | FIXED (code) | Accès refusé sans emplacement. Régularisation des données réelles : BLOCKED (accès base). |
| P0-06 | 1 | MFA qui laisse passer si la clé est absente | P0 | FIXED (code) | `MFA_ENCRYPTION_KEY` en production : NOT TESTED. |
| P0-08 | 6 | Script de restauration sans contrôle de cible | P0 | FIXED (code) | Restauration réelle sur base jetable : BLOCKED. |
| STAFF-215 | 1 | Matrice complète des 215 routes `/staff/*` | P0 | NOT TESTED | Seules les routes critiques ont un test HTTP par rôle. |
| P0-15 | 1 / 4 | Tests OTP (`requestOtp`, `verifyOtp`) | P1 | ISSUE ou NOT TESTED | Aucun test au 02/12 ; état actuel non vérifié. |
| P0-14 | 5 | Tests adaptateurs CinetPay et PayDunya | P0 | ISSUE ou NOT TESTED | Même remarque. Aucun essai réel fournisseur. |
| P0-05 | 1 | Type de compte Agence (Option C) | P1 | FIXED (code, selon l'audit) | Recette navigateur : NOT TESTED. |
| P0-18 | 6 | Conservation des justificatifs | P2 | BLOCKED | Décision du 05/12 : `retentionDays = 0` conservé jusqu'à validation juridique. |
| P0-07 | 6 | Analytics et consentement | P2 | BLOCKED | Validation juridique et APDP en attente. |
| DOC-01 | 0 | `LIVE.md` et `CURRENT_TASK.md` obsolètes | P2 | FIXED (cette branche) | Mis à jour par cette branche. |
| PUB-01 | 3 | `/mentions-legales` en 404 | P1 | ISSUE (cause probable) | La route existe ; elle renvoie 404 si le réglage `site.mentions` est vide. Le lien de `public/js/pages/login.js` est affiché sans condition, alors que le pied de page serveur le masque si le réglage est vide. Valeur en production : NOT TESTED. |
| PUB-02 | 3 | `/downloads/ika-so.apk` | P1 | NOT TESTED | Fichier présent (13 019 931 octets). MIME, en-têtes, intégrité, téléchargement : à vérifier. |
| DATA-01 | 2 | Maison classée parmi les terrains | P0/P1 | NOT TESTED | Hors audit du 02/12. |
| DATA-02 | 2 | Surfaces de 13 m² et 15 m² | P1 | NOT TESTED | Idem. |
| PUB-03 | 3 | Carte absente sur une fiche | P1 | NOT TESTED | Idem. |
| UX-01 | 4 / 7 | Parcours utilisateurs et responsive | P1 / P2 | NOT TESTED | Nécessite un navigateur. |
| CI-01 | 8 | Couverture CI des domaines sensibles | transversal | NOT TESTED | À examiner. |

## 4. Corrections déjà réalisées
P0-19, droits financiers (migration 117), P0-04, P0-06, P0-08, P0-05 : voir §3 et le rapport du 02/12 (§13.17 à 13.19).

## 5. Tâches bloquées
P0-18, P0-07, régularisation des SUPERADMIN réels, restauration réelle, clé MFA en production.

## 6. Limites
Ce chat ne peut ni exécuter de tests, ni ouvrir un navigateur, ni lire la production. Les phases 2, 3, 4 et 7 exigent un agent avec exécution sur base PostgreSQL jetable.

## 7. Prochaine tâche
Phase 0 : lire `ETAT_REPRISE_AGENT.md`, `Important/SUIVI.md` et les branches ; rapprocher les anomalies du rapport n° 1 et du complément du 9 décembre. Puis Phase 2, lot 2.1 (catégories), qui commence par la reproduction sur base de test.

## 8. Garde-fous
Aucune fusion dans `main`, aucun déploiement, aucune migration, aucune modification de production.
