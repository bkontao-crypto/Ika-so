# FEUILLE DE ROUTE D'EXÉCUTION — PHASE 0 : ÉTAT DES LIEUX

- Date : 9 décembre 2026 (mise à jour après lecture de `ETAT_REPRISE_AGENT.md`, de l'audit de consolidation du 06/12 et de la liste des PR fermées)
- Base : `main`, commit `5cab3433038c5a1c2b37f80ab50015a01b8effd3` (fusion PR #217)
- Branche de travail : `audit/roadmap-phase0-2026-12-09`
- Nature : lecture seule du dépôt via GitHub, depuis un chat sans exécution de code. Aucun test lancé, aucune base, aucun Render/Neon, aucune migration, aucun déploiement.
- Statut : **PARTIELLE**

## 1. Éléments examinés
`AGENTS.md`, `ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` (skill OWNER GUARDIAN), `Dossier_Suivi/00_INDEX.md`, `ETAT_REPRISE_AGENT.md` (dernière mise à jour du 05/12), `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md` (annexes jusqu'au 05/12), `AI_CONTROL/08_REPORTS/2026-12-06_AUDIT_CONSOLIDATION_IKA_SO.md`, la liste des 25 dernières PR fermées, `server/routes/seo.js`, `public/downloads/`, `test/p0-security-http.test.js`.

## 2. Non examinés (à faire)
- Rapport d'audit n° 1 et complément du 9 décembre de la feuille de route (non présents dans le dépôt lu ; à fournir par le propriétaire).
- `Important/SUIVI.md`, branches existantes (pas d'outil de listage disponible dans ce chat), workflows CI actuels.
- Rapports `2026-12-03` à `2026-12-06` (TASK-025 à TASK-032) : seuls leurs titres sont connus.
- Anomalies catégories maison/terrain, surfaces 13 m² et 15 m², carte absente : absentes de tous les rapports lus.

## 3. Constat de gouvernance
- La Phase 0 de la feuille de route recoupe des audits déjà faits : audit initial actualisé (02/12), audit des routes staff (03/12), contre-audit des accès staff (05/12), consolidation (06/12, PR #201 fusionnée le 08/12). Ne pas les refaire : s'y rattacher.
- Plusieurs agents écrivent sur `main` le même jour (PR #207 à #217 du 09/12 : i18n, alertes, transactions, partenaires, formulaire annonceur). Le dernier `ETAT_REPRISE_AGENT.md` date du 05/12 et ne les couvre pas. Règle de `AGENTS.md` : un seul agent écrivain par tâche ou branche.

## 4. Tableau des anomalies

| ID | Phase | Sujet | Priorité | Statut | Preuve / limite |
|---|---|---|---|---|---|
| P0-19 | 1 | Accès MODERATOR à Premium, Badge Étoile, hub des demandes | P0 | FIXED (code) | Gardes présentes ; `test/p0-security-http.test.js` sur `main` ; CI du 02/12 : 856 à 861 tests verts. Non relancé ici. |
| P0-FIN | 1 / 5 | Droits financiers non délégables (Option A), migration 117 | P0 | FIXED (code) | Migration et tests PostgreSQL en CI. Exécution sur base réelle : NOT TESTED. |
| P0-04 | 1 | SUPERADMIN sans emplacement | P0 | FIXED (code) | Accès refusé sans emplacement. Régularisation des données réelles : BLOCKED (accès base). |
| P0-06 | 1 | MFA qui laisse passer si la clé est absente | P0 | FIXED (code) | `MFA_ENCRYPTION_KEY` en production : NOT TESTED. |
| P0-08 | 6 | Script de restauration sans contrôle de cible | P0 | FIXED (code) | Restauration réelle sur base jetable : BLOCKED. |
| P0-14 | 5 | Tests adaptateurs CinetPay et PayDunya | P0 | FIXED (tests fusionnés, à relire) | PR #196 (adaptateurs) et PR #198 (callback PayDunya) fusionnées le 06/12. Rapports TASK-031 et TASK-032 non relus. Aucun essai réel fournisseur : NOT TESTED. |
| P0-15 | 1 / 4 | Tests OTP (`requestOtp`, `verifyOtp`, table `ika_otp`) | P1 | ISSUE (probable) | La recherche de code dans `test/` ne trouve rien (09/12). L'index de recherche peut être incomplet : à confirmer par lecture du dossier `test/`. |
| STAFF-215 | 1 | Matrice complète des 215 routes `/staff/*` | P0 | PARTIEL | Audit des routes staff du 03/12 et contre-audit du 05/12 présents ; couverture HTTP par rôle limitée aux routes critiques. À reprendre depuis ces deux rapports. |
| P0-05 | 1 | Type de compte Agence (Option C) | P1 | PARTIEL | TASK-019 : migrations 118 et 119 annoncées par `ETAT_REPRISE_AGENT.md` ; statut de fusion de la PR #138 non vérifié ici. |
| P0-18 | 6 | Conservation des justificatifs | P2 | BLOCKED | Décision du 05/12 : `retentionDays = 0` conservé jusqu'à validation juridique. |
| P0-07 | 6 | Analytics et consentement | P2 | BLOCKED | Validation juridique et APDP en attente. |
| DOC-01 | 0 | `LIVE.md` et `CURRENT_TASK.md` obsolètes | P2 | FIXED (cette branche) | Mis à jour par cette branche. |
| DOC-02 | 0 | `ETAT_REPRISE_AGENT.md` en retard | P2 | ISSUE | Dernière mise à jour : 05/12. Fichier tenu par un autre agent : non modifié ici. |
| CONTACT-01 | 3 | Bloc « Une question ? » : coordonnées figées | P2 | FIXED | PR #209 fusionnée le 09/12 à 04:31 UTC. Ligne « Bamako, Mali » toujours fixe : décision du propriétaire attendue. |
| PUB-01 | 3 | `/mentions-legales` en 404 | P1 | ISSUE (cause probable) | La route existe ; elle renvoie 404 si le réglage `site.mentions` est vide. Le lien de `public/js/pages/login.js` est affiché sans condition, alors que le pied de page serveur le masque si le réglage est vide. Valeur en production : NOT TESTED. |
| PUB-02 | 3 | `/downloads/ika-so.apk` | P1 | NOT TESTED | Fichier présent (13 019 931 octets). MIME, en-têtes, intégrité, téléchargement : à vérifier. |
| DATA-01 | 2 | Maison classée parmi les terrains | P0/P1 | NOT TESTED | Hors de tous les rapports lus. |
| DATA-02 | 2 | Surfaces de 13 m² et 15 m² | P1 | NOT TESTED | Idem. |
| PUB-03 | 3 | Carte absente sur une fiche | P1 | NOT TESTED | Idem. |
| UX-01 | 4 / 7 | Parcours utilisateurs et responsive | P1 / P2 | NOT TESTED | Nécessite un navigateur. |
| CI-01 | 8 | Couverture CI des domaines sensibles | transversal | NOT TESTED | À examiner. |
| CONS-01 | 2 / 3 | 27 constats de doublons et liens morts (audit du 06/12) | P2 | OUVERT | Ex. : liens `#/aide` et `#/profil-legacy` morts, deux liens de registre erronés, double écriture du logo. Voir le rapport du 06/12. |

## 5. Corrections déjà réalisées
P0-19, droits financiers (migration 117), P0-04, P0-06, P0-08, P0-14 (tests), CONTACT-01.

## 6. Tâches bloquées
P0-18, P0-07, régularisation des SUPERADMIN réels, restauration réelle, clé MFA en production.

## 7. Limites
Ce chat ne peut ni exécuter de tests, ni ouvrir un navigateur, ni lire la production. Les phases 2, 3, 4 et 7 exigent un agent avec exécution sur base PostgreSQL jetée.

## 8. Prochaine tâche
Phase 0 : lire `Important/SUIVI.md`, les rapports `2026-12-03` et `2026-12-05` et la liste des branches ; vérifier le statut de la PR #138 et la présence de tests OTP dans `test/`. Puis Phase 2, lot 2.1 (catégories), qui commence par la reproduction sur base de test.

## 9. Garde-fous
Aucune fusion dans `main`, aucun déploiement, aucune migration, aucune modification de production.
