# Backlog et tableau de bord

État initial établi le 2026-11-29, mis à jour le même jour par TASK-005, TASK-006, TASK-007, TASK-008, TASK-009, TASK-010 et TASK-011, puis le 2026-11-30 par la clôture documentaire de TASK-011 et par TASK-013 (lignes TASK-012 et TASK-013, lots suivants proposés). Rien n'est inventé : chaque ligne cite sa source. Une tâche du backlog n'est pas autorisée tant que la colonne Autorisation ne le dit pas.

État vérifié le 2026-12-02 : PR #125 fusionnée à 07:15 UTC (commit `ebe08fc0`) et PR #128 fusionnée à 07:43 UTC (commit `4cac6449`), documentation uniquement. CI du head PR #128 : run `46834614908` réussi ; la CI PR #130 est en cours sur sa dernière révision. Le rapport actualisé est `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md`. Les statuts historiques ci-dessous doivent être relus à la lumière de cet état.

## Tâches
| ID | Tâche | Statut | Autorisation | Branche / PR | Source et notes |
|---|---|---|---|---|---|
| TASK-034 | Consolidation complète IKA SÔ — Phase 0 : audit actualisé et architecture cible | VALIDÉE PAR LE PROPRIÉTAIRE le 09/12/2026 ; PR #201 fusionnée le 08/12/2026 | Niveau A : audit/documentation uniquement ; validation du rapport confirmée | PR #201 fusionnée dans main | Rapport `AI_CONTROL/08_REPORTS/2026-12-06_AUDIT_CONSOLIDATION_IKA_SO.md` ; fiche `AI_CONTROL/03_TASKS/TASK-034_CONSOLIDATION_PHASE0.md`. Aucun code ni changement de production dans TASK-034. |
| TASK-036 | Développement du Lot 1 TASK-035 — paramètres canoniques | FUSIONNÉE — PR #220 fusionnée par le propriétaire le 09/12/2026 à 19:43:47 UTC ; commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef` | Autorisation explicite du propriétaire le 09/12/2026 : Lot 1 uniquement | Branche `feat/task-036-lot1-parametres-canoniques-2026-12-09` ; PR #220 fusionnée | Fiche `AI_CONTROL/03_TASKS/TASK-036_LOT1_PARAMETRES_CANONIQUES.md` ; CI code/test #48381018358 réussie ; aucun déploiement ou test production revendiqué. |
| TASK-037 | Développement du Lot 2 TASK-035 — file centrale des demandes | CODE LIVRÉ — CI push #48392053629 réussie (1 063/1 063) ; contrôle CI du dernier HEAD en cours ; PR #221 en brouillon | Autorisation explicite du propriétaire le 09/12/2026 : Lot 2 uniquement ; sans fusion ni déploiement | Branche `feat/task-037-lot2-file-demandes-2026-12-09` ; PR #221 non fusionnée | Fiche `AI_CONTROL/03_TASKS/TASK-037_LOT2_FILE_DEMANDES.md` ; rapport `AI_CONTROL/08_REPORTS/TASK-037_LOT2_FILE_DEMANDES.md` ; quatre catégories, filtres, recherche, pagination, tiroirs ; limites historiques des endpoints signalées ; recette navigateur/Android restante ; lots 3 à 7 exclus. |
| TASK-035 | Architecture détaillée des interfaces unifiées | VALIDÉE PAR LE PROPRIÉTAIRE le 09/12/2026 ; PR #219 fusionnée dans main à 18:39:14 UTC | Niveau A : conception, cartographie et documentation ; aucun développement dans TASK-035 | Branche `docs/task-035-interfaces-unifiees-2026-12-09` ; PR #219 fusionnée ; commit `3faab63a6498f4059dbb956ade9a6a1b8cce95c9` | Rapport `AI_CONTROL/08_REPORTS/TASK-035_ARCHITECTURE_INTERFACES_UNIFIEES.md` ; 27 constats cartographiés ; Lot 1 autorisé séparément par TASK-036. |
| TASK-025 | Audit service par service des routes staff et couverture HTTP des délégations ; sauvegardes/restauration ; notifications/newsletters | EN COURS — PR #147 fusionnée (CI verte) ; correction newsletter PR #148 en brouillon, CI à contrôler | EXEC-001 active / niveau A pour correction réversible sur branche dédiée ; aucune fusion ni production | PR #148 : fix/task-025-newsletter-reservation-2026-12-04 | Dossier_Suivi/00_INDEX.md, Important/SUIVI.md, AI_CONTROL/03_TASKS/CURRENT_TASK.md. Verrou newsletter corrigé en test : échec de lecture des abonnés après réservation sent_at libère maintenant la réservation. Matrice HTTP complète des 216 endpoints et audit des autres services restent ouverts. |
| TASK-029 | Audit messagerie privée, webhooks et notifications ciblées | FUSIONNÉE — PR #188, commit `0a466c4a537f3f500950694b9c4bcd63505cf977` | Niveau A ; fusion effectuée par le propriétaire | PR #188 | 1005 tests réussis sur le HEAD code testé ; règles d'accès aux pièces d'identité conservées |
| TASK-030 | Outbox durable, reprises et quotas partagés des notifications externes | EN COURS — code et migration additive 133 préparés ; CI verte (1014 tests) | Niveau C explicitement accordé le 05/12/2026 ; aucune fusion ni application réelle | Branche `feature/task-030-notification-outbox-quotas-2026-12-05` | Fiche et rapport TASK-030 ; livraison au moins une fois ; consentement, confidentialité et WhatsApp Premium-only préservés |
| TASK-000 | Activation du système AI_CONTROL | `VÉRIFIÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°45, fusionnée le 2026-11-29 à 18h28 UTC | Vérifié par TASK-005 : commit de fusion présent sur la branche principale, fichiers présents, 2 contrôles `test` réussis sur la PR. Non vérifié : déploiement éventuel |
| TASK-001 | Apporteurs d'affaires, Phase 4 étape 4 (écrans Owner Center et site) | `FUSIONNÉE` (PR n°44, fusion du 2026-11-29 à 15h47 UTC) | Accordée par le propriétaire (demande de la PR, selon la fiche de reprise) | PR n°44 | Historique Git. Vérification après fusion et déploiement : non vérifiée |
| TASK-002 | Phase 5 : journal financier, répartition, portefeuilles, retraits, transactions immobilières (découpée en lots) | Lots 1 à 5 réalisés/fusionnés (voir TASK-008, TASK-011, TASK-012, TASK-014). Lot 5 (TASK-014), étapes 1 à 4 fusionnées ; lot 6 (TASK-015) : `EN COURS` (étape 3 autorisée le 2026-12-01) | Lots exécutés selon les autorisations consignées dans les fiches et accords du propriétaire | Lot 5 : PR n°79, n°83, n°85, n°90 et n°92 | `ETAT_REPRISE_AGENT.md` ; `SUIVI_EXECUTION.md` ; fiche TASK-014. Production non vérifiée |
| TASK-003 | Ajouter `permissions: contents: read` au workflow CI | `À PROPOSER` | En attente (autorisation distincte : workflow, niveau C) | À définir | Audit TASK-000, recommandation facultative |
| TASK-004 | Renvoi vers `AI_CONTROL/00_START_HERE.md` dans `ETAT_REPRISE_AGENT.md` et dans `README.md` | Fiche de reprise : fait dans TASK-005 ; `README.md` : `À PROPOSER` | Fiche de reprise : couverte par TASK-005 ; `README.md` : en attente | PR n°46 | Audit TASK-000 |
| TASK-005 | Clôture de TASK-000 et alignement des fiches de suivi (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°46, fusionnée le 2026-11-29 à 18h45 UTC | Voir `APPROVALS.md` |
| TASK-006 | Carte de relais `LIVE.md`, fiche de reprise allégée, niveaux d'accord A/B/C (documentation) | `FUSIONNÉE` | Accordée le 2026-11-29 (expirée à la fusion) | PR n°47, fusionnée le 2026-11-29 à 18h52 UTC | 2 contrôles `test` réussis sur la PR |
| TASK-007 | Corrections des fiches de suivi (jeton, Render, état courant) | `FUSIONNÉE` | « CORRIGER TASK-007 » le 2026-11-29, niveau C (expirée à la fusion) | PR n°48, fusionnée le 2026-11-29 à 19h36 UTC | Historique Git (commit de fusion `e321c2a`). Contrôle `test` de la PR : non relu par TASK-009 |
| TASK-008 | TASK-002 lot 2 : lecture du journal financier et écran Owner Center (sans migration) | `VÉRIFIÉE` (avec le correctif de TASK-010) | « CORRIGER TASK-008 » puis « CONTINUER TASK-008 » le 2026-11-29, niveau A (expire à la fusion de la PR de clôture) | PR n°52 (verrou), n°53 (serveur), n°54 (écran), fusionnées le 2026-11-29 à 20h35, 20h49 et 20h58 UTC ; clôture documentaire : branche `docs/task-008-cloture` | Fiche `AI_CONTROL/03_TASKS/TASK-008_JOURNAL_LECTURE.md` ; `docs/JOURNAL_FINANCIER.md`. Contrôle `test` de la PR n°54 réussi, déclaré par le propriétaire (non relu par l'agent). Vérification : recette navigateur du 2026-11-29 (Claude Code, base jetable PostgreSQL 16, paiements d'essai) : clair, sombre, ordinateur, mobile iPhone 13, état vide, pagination 50 puis 65 sans doublon, filtre devise, réinitialisation, 0 erreur console ; débordement en largeur trouvé et corrigé par TASK-010 ; `npm test` 730/730 en local. Production non vérifiée |
| TASK-009 | Resynchronisation des fiches de suivi après les PR n°48 à 50 (retours arrière 103 et 102, `LIVE.md`, `CURRENT_TASK.md`, backlog) | `FUSIONNÉE` | « CORRIGER TASK-009 » le 2026-11-29, niveau A (expirée à la fusion) | PR n°51, fusionnée le 2026-11-29 à 20h31 UTC | Voir `APPROVALS.md` |
| TASK-010 | Correctif : l'écran Journal financier débordait en largeur (bloc du tableau sans `min-width: 0` dans la grille) | `FUSIONNÉE` | Formulaire du 2026-11-29 (« Corriger maintenant »), niveau A (expire à la fusion) | Branche `fix/task-010-journal-debordement` | `public/js/owner/v-journal.js`, `test/journal-ecran.test.js` ; `npm test` 731/731 en local (PostgreSQL 16) ; navigateur : débordement 0 en clair, sombre, ordinateur et mobile |
| TASK-011 | TASK-002 lot 3 : moteur de répartition (§21) | Étape 1 (règles pures) : `FUSIONNÉE` (PR n°59), correctifs : `FUSIONNÉE` (PR n°60, 2026-11-30, commit de fusion `024a7ca`). Étape 2 (migration 107) : `FUSIONNÉE` (PR n°62, 2026-11-30, commit de fusion `e4fba2d`). Étape 3 (service, parts au journal) : `FUSIONNÉE` (PR n°64, 11h27 UTC). Étape 4 (routes et écran) : `FUSIONNÉE` (PR n°65, 11h38 UTC, commit `9bd5c0f`). Non déployé (Auto-Deploy Render désactivé) | Décisions des 6 questions : 2026-11-29. Étape 1 : « CONTINUER TASK-011 étape 1 », niveau A (expire à la fusion). Correctifs : fusion accordée explicitement par le propriétaire le 2026-11-30. Étape 2 : niveau C accordé le 2026-11-30 (voir `APPROVALS.md`), expiré à la fusion. Étape 3 : « je vous autorise l'étape 3 » (2026-11-30), niveau A, expire à la fusion. Étape 4 : « j'autorise l'étape 4 » (2026-11-30), niveau A, expire à la fusion | Étape 1 : PR n°59, branche `feature/task-011-regles-repartition`. Correctifs : PR n°60, branche `fix/task-011-regles-validation`. Clôture documentaire : branche `docs/task-011-cloture`. Étape 2 : PR n°62, branche `feature/task-011-migration-107` ; clôture : branche `docs/task-011-etape2-cloture` | Fiche `AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md` ; `server/lib/split-rules.js`, `test/split-rules.test.js` ; `npm test` 739/739 en local (PostgreSQL 16) pour l'étape 1. Correctifs : 2 contrôles `test` réussis sur la PR n°60 (tête `b2a6212`, conclusion relue par l'agent, détail non lu) ; `npm test` non relancé en local après les correctifs ; contrôle sur `main` après fusion : non lu ; étape 2 : vérification après fusion (Claude Code, 2026-11-30) : `npm test` 743/743 sur PostgreSQL 16 local au commit de fusion `e4fba2d`, `stamp-sw:check` à jour ; 2 contrôles `test` réussis sur la PR n°62. Migration 107 en production : non déployée (Auto-Deploy de Render désactivé, déclaré le 2026-11-30) ; étape 3 : branche `feature/task-011-etape3-service`, `npm test` 745/745 sur PostgreSQL 16 local, `stamp-sw:check` à jour ; étape 4 : branche `feature/task-011-etape4-ecran`, `npm test` 750/750 sur PostgreSQL 16 local, `stamp-sw:check` à jour ; recette navigateur (base jetable) : création, simulation 10 000 → 4 000 / 6 000, activation, interrupteur ; débordement 0 en clair, sombre, ordinateur et mobile ; 0 erreur console |
| TASK-012 | TASK-002 lot 4 : portefeuilles (§20), commissions d'apporteurs au journal, reprise de l'historique | Fiche : `FUSIONNÉE` (PR n°67). Étape 1 (lecture des soldes, sans migration) : `FUSIONNÉE` (PR n°68, 2026-11-30, 13h20 UTC). Étape 2 (migration 108, commissions au journal) : `FUSIONNÉE` (PR n°71, 19h18 UTC). Étape 3 (écrans) : `FUSIONNÉE` (PR n°72, 20h33 UTC, commit `1d75119`). Étape 4 (script de reprise) : `FUSIONNÉE` (PR n°74, 22h09 UTC, commit `d79d121`). Exécution du script de reprise : non confirmée. Non déployé | Fiche : « Ouvre le PR de documentation et fusionne » (2026-11-30). Étape 2 : « TASK-012 étape 2 (migration 108 éventuelle, niveau C) » (2026-11-30). Étapes 1, 3 et 4 : demandes du propriétaire dans les conversations du 2026-11-30 ; formulations non consignées dans `APPROVALS.md`, à confirmer par le propriétaire | Fiche : branche `docs/task-012-fiche-portefeuilles`. Étape 1 : branche `feature/task-012-portefeuilles-lecture`. Étape 2 : branche `feature/task-012-etape2-journal`. Étape 3 : branche `feature/task-012-etape3-ecrans`. Étape 4 : branche `feature/task-012-etape4-reprise`. Documentation : PR n°70, n°73 et n°75 | Fiche `AI_CONTROL/03_TASKS/TASK-012_PORTEFEUILLES.md` ; `docs/PORTEFEUILLES.md`, `docs/COMMISSIONS_APPORTEURS_JOURNAL.md`, `docs/REPRISE_COMMISSIONS_JOURNAL.md`. Étape 1 : 2 contrôles `test` réussis sur `dfa679d` (détail non lu) et `npm test` 751/751 en bac à sable le 2026-11-30 sur `main` au commit `7bebd12`. Étape 2 : `npm test` 752/752 en bac à sable avant fusion, 108 appliquée, retour arrière, réappliquée. Étape 3 : 2 contrôles `test` réussis (détail non lu) ; recette navigateur « tout est conforme » déclarée par le propriétaire, non vue par l'agent. Étape 4 : 2 contrôles `test` réussis sur la PR n°74 (relus via l'API, détail non lu) ; le propriétaire confirme « le test a été fait sur GitHub et s'est bien passé » ; aucun `npm test` local ; script jamais lancé à la connaissance de l'agent. Production non vérifiée |
| TASK-013 | Resynchronisation des fiches de suivi sur l'état réel et proposition de la suite de l'ordonnance (documentation) | `FUSIONNÉE` (PR n°76, 2026-11-30 à 23h46 UTC, commit de fusion `cf8f1a0`) | « ok fait les 2 » le 2026-11-30, niveau A (expire à la fusion) | Branche `docs/task-013-resync-ordonnance` | `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, ce backlog, `APPROVALS.md`. Aucun code, aucune migration |
| TASK-014 | Phase 5 lot 5 : retraits (§20.1) : demande, contrôle du solde, vérification du compte, validation, exécution manuelle et via API fournisseur, référence et écriture financière liée | `FUSIONNÉE` : étapes 1 à 4 terminées dans le dépôt (migrations 109, 110, 111 ; PR n°79, n°83, n°85, n°90 et n°92). Étape 4 PayDunya PUSH : Orange Money Mali uniquement ; Wave/Moov manuels | Étapes 1 à 4 autorisées et fusionnées ; étape 4 autorisée le 2026-12-01 ; PR n°92 fusionnée par le propriétaire | Étape 1 : PR n°79 ; étape 2 : PR n°83 et n°85 ; étape 3 : PR n°90 ; étape 4 : PR n°92, commit `496fa62a` | Fiche `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md` ; `docs/RETRAITS.md`. CI finale workflow n°1191 : 813/813, 0 échec, 0 ignoré. Recette navigateur et essais PayDunya réels non effectués ; aucune activation, aucun déploiement ; retraits coupés par défaut |
| TASK-015 | Phase 5 lot 6 : dossiers de transactions immobilières (location/vente), statuts, justificatifs et cadrage des commissions | `EN COURS` — étapes 1 (PR n°95), 2 (PR n°96) et correctif de test (PR n°97) fusionnés ; étape 3 autorisée, PR n°98 en brouillon ; corrections de recette en cours ; recette à faire | Étape 3 autorisée le 2026-12-01, niveau A (interfaces, sans migration) ; niveau C maintenu pour toute migration | PR n°95, PR n°96 (`e22662d`), PR n°97 (`6478d85c`), PR n°98 ; branche `feature/task-015-interfaces` | `AI_CONTROL/03_TASKS/TASK-015_TRANSACTIONS.md`. Migration 112 préparée mais non exécutée ; CI n°1262 réussie pour PR n°97 ; première CI interfaces a révélé des défauts de syntaxe, marque, sitemap et empreinte SW, corrections appliquées ; nouvelle CI attendue ; commissions bloquées jusqu'à avis juridique professionnel au Mali et validation du barème ; retraits désactivés |
| TASK-016 | Compléments Phase 3 : abonnements agences (§5.2–5.3), emplacements sponsoring (§6.2), écran client unifié | `FUSIONNÉE — RECETTE EN COURS` : PR n°101 fusionnée ; CI post-fusion réussie ; recette navigateur/Android, téléversement visuel et validations métier restantes | Développement et migration additive 113 autorisés en branche le 2026-12-01 ; PR fusionnée par le propriétaire le 2026-12-01. Base réelle, activation commerciale et déploiement toujours exclus | Branche `feature/task-016-abonnements-sponsoring`, PR n°101 fusionnée ; commit `14bc98d` | `AI_CONTROL/03_TASKS/TASK-016_ABONNEMENTS_SPONSORING.md` ; workflow post-fusion `46763977829` réussi ; migration 113 préparée mais non exécutée en base réelle ; produits initiaux inactifs ; aucun changement de formule avant échéance exacte ; recette fonctionnelle restante |
| TASK-017 | Phase 6 : services complémentaires, un module à la fois. Ordre proposé : contacts qualifiés (consentement §9.2 d'abord), vérifications payantes, visites payantes, services professionnels, publicités intégrées au moteur économique, gestion immobilière | `À PROPOSER` | En attente, une autorisation par module. Niveau C probable (migrations) | À définir | Aucun code ni aucune migration correspondants à ce jour (migrations 001 à 108 relues). Un audit ciblé par module doit précéder toute demande de développement |
| TASK-018 | Documents manquants du §32 (`DOCUMENTATION_PAIEMENTS.md`, `DOCUMENTATION_COMMISSIONS.md`, `GUIDE_OWNER_CENTER_ECONOMIQUE.md`, `PLAN_TESTS_ECONOMIQUES.md`, `ETAT_ACTUEL.md`), à rédiger d'après le code et les docs existants sans doublon | `À PROPOSER` | En attente. Niveau A (documentation seule) | À définir | Peut se faire à tout moment. Le rapport de sécurité, le rapport de non-régression et la recette finale (Phase 7) dépendent de la fin des autres lots |
| TASK-019 | Nouvelle interface connexion/inscription ; identifiants multiples, OTP, choix fixe Client/Propriétaire/Agence, Mali +223 | `FUSIONNÉE — RECETTE RESTANTE` | Décisions propriétaire du 02/12/2026 consignées dans la fiche TASK-019 ; aucune nouvelle autorisation de production | PR #118, fusionnée le 02/12/2026 à 04:30:53 UTC ; commit `89e2ef333f0a6f2852ea23677d97b3a22da84199` | CI ultérieure sur `main` : 846/846 tests, 0 ignoré ; restent recette navigateur, SMS réel et clarification du type de compte : le choix CLIENT/OWNER/AGENCY n'est pas stocké dans account_type ; il devient display_role via /me/otp, lequel alimente aussi la catégorie commerciale AGENCY/PRO_OWNER sans preuve d'approbation annonceur |
| TASK-020 | Phase 0 : finaliser l'audit des routes et permissions staff, deux titulaires Superadmin, MFA, sauvegardes/restauration, migrations et recettes | `EN COURS` — audit statique approfondi ; contrôles de production et recettes externes non réalisés | Audit et documentation autorisés ; décision propriétaire du 2026-12-02 : Option A — Sécurité stricte (ADMIN limités aux modules/dossiers et permissions explicitement délégués ; décisions Premium et opérations financières sensibles réservées au SUPERADMIN) | Branche `audit/phase-0-security-policy-2026-12-02` ; PR à créer après poursuite de l'audit | Rapport `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md` §13–13.11 (écarts Premium/Badge/hub, délégation financière et garde Owner ; §13.6 détaille paiements, tarifs, commandes et remboursements) ; décision enregistrée dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`. 215 routes staff recensées ; matrices disponibles pour 138 routes déléguées et 77 routes à garde explicite. Revue ciblée de 23 services effectuée ; revue individuelle des 138 délégations et tests HTTP par rôle restent ouverts. Risques P0 documentés : comptes SUPERADMIN sans slot et protection insuffisante du dernier slot ; modules Owner annoncés délégables mais refusés par owner.stats/SUPERADMIN ; MODERATOR bloqué sur la restriction de compte malgré moderation.restrict ; MFA fail-open si clé absente ; élévation de privilèges et divulgation possible via requireOwnerGate sur Premium, badge Étoile et hub des demandes. Autres écarts : choix de compte non persisté comme account_type, statut AGENCY déduit de display_role à confirmer, OTP et adaptateurs checkout sans tests dédiés identifiés, restore-check sans garde technique de cible jetable. PR #130 fusionnée à 17:57:30 UTC (commit `5cfc1721`) ; PR #132 documentaire fusionnée à 17:56:11 UTC (commit `4f59804a`). CI sur la base auditée : 846 tests réussis ; aucune nouvelle suite de tests exécutée par cette étape. Aucun code applicatif ni script de sauvegarde exécuté ; aucune correction autorisée |

Statuts autorisés : `À FAIRE`, `À PROPOSER`, `EN ATTENTE D'AUTORISATION`, `EN COURS`, `EN PAUSE`, `EN RELAIS`, `EN REVUE`, `EN ATTENTE D'APPROBATION`, `FUSIONNÉE`, `VÉRIFIÉE`, `BLOQUÉE`, `ABANDONNÉE` (définitions dans `00_START_HERE.md`).

| TASK-021 | Centre de contrôle Superadmin : activation hybride des modules | `INTÉGRÉ DANS MAIN — RECETTE FINALE RESTANTE` | PR #167 fusionnée ; aucun déploiement effectué dans cette reprise | PR #170 passation, #171 correction lien, #172 test reprise alertes — toutes brouillons, non fusionnées | CI main 931/931 réussie ; PR #171 CI réussie (931/931 sur les deux exécutions). PR #172 test file simulée en CI, deux jobs encore en cours au dernier contrôle. Restent PostgreSQL réel, navigateur mobile/desktop, fournisseurs externes et effets métier pendant coupure. Voir TASK-021 §23–25. |
| TASK-024 | Audit approfondi des 216 endpoints staff, cohérence des permissions et tests HTTP | CORRECTIFS INITIAUX FUSIONNÉS ; audit exhaustif poursuivi dans TASK-025 | EXEC-001 : corrections réversibles et tests sur branche dédiée autorisés ; fusion, déploiement, migration réelle et accès production exclus | PR #140 fusionnée ; commit de fusion `041db6d98b993d1c7e8d3d05d3beb9397db7e2cc` | Rapport `AI_CONTROL/08_REPORTS/2026-12-03_AUDIT_ROUTES_STAFF.md` ; 216 endpoints runtime / 215 déclarations ; 113 gardes explicites / 102 gardes service ; CI post-fusion run #3117 réussie. La couverture HTTP exhaustive reste ouverte. |
## Agents
| Agent | État | Tâche | Dernière activité connue |
|---|---|---|---|
| Claude (claude.ai, projet « Ika So ») | TASK-013 (documentation) en revue ; TASK-012 étape 4 (PR n°74) fusionnée par le propriétaire ; fiche de reprise remise à jour par la PR n°75 | TASK-008, TASK-011, TASK-012 (étape 4 et suivi), TASK-013 | 2026-11-30 |
| Claude Code (session du 2026-11-29) | Premier commit de la PR n°49 à 19h47 UTC, puis reprise de la PR par Claude (claude.ai) ; PR fusionnée à 20h04 UTC ; pause non déclarée, à confirmer par l'utilisateur | TASK-001, TASK-002 lot 1 | 19h47 UTC |
| Claude Code (session du 2026-11-29 soir, reprise le 2026-11-30) | Pause déclarée (limite de tokens) après la fusion de la PR n°65 ; passation sur `docs/passation-2026-11-30` | TASK-010, TASK-011 | 2026-11-30 |
| ChatGPT (session du 2026-12-01) | En cours | TASK-015 étape 3 — interfaces propriétaire/agence et Owner Center | 2026-12-01 |
| Autres comptes (ChatGPT/Codex, etc.) | Aucun autre agent déclaré | Aucune | Aucune |

Un agent ajoute ou met à jour sa ligne à la prise de tâche et à la pause. L'utilisateur peut corriger ce tableau à tout moment.

## Décisions et actions en attente du propriétaire
Source : `ETAT_REPRISE_AGENT.md`, section 3 (points ouverts de la Phase 4, de la Phase 3B, constats et anciennes branches).
- Sort du fichier de suivi propre aux annonces expirées : voir la section 3 de la fiche de reprise.
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches (voir `06_GITHUB/GITHUB_WORKFLOW.md`).
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git signalée invalide par l'audit de TASK-000 (réglage local du propriétaire).
- Avant le déploiement des migrations 106, 107 et 108 : sauvegarde ou branche Neon (elles s'appliquent au démarrage du serveur).
- Reprise des commissions (TASK-012 étape 4) : décider de lancer d'abord la simulation sur une copie ou une branche Neon, puis l'écriture, avec l'interrupteur `referral_journal` activé.
- Paiements réels : tester CinetPay et PayDunya avec de vraies opérations avant de déclarer un opérateur disponible (§18 et §34 de l'ordonnance).
- TASK-014 (retraits) : étapes 1 à 4 fusionnées ; avant toute ouverture réelle, confirmation réglementaire au Mali et exécution de la reprise des commissions (voir fiche TASK-014).
- Confirmer les formulations d'accord de TASK-012 étapes 1, 3 et 4 pour le registre `APPROVALS.md`.
- Décision à prendre plus tard : `provider_ref` d'un remboursement saisi avant la confirmation du fournisseur reste vide dans le journal ; le corriger demanderait un nouveau type d'écriture (lot ultérieur).
- Journal financier : entrée de menu visible ou non aux admins délégués.

- **TASK-020 — compléments §13.16 :** inventaire des 215 routes du routeur principal rapproché (138 déléguées + 77 explicites). Confirmation critique des accès MODERATOR aux dossiers Premium/Badge Étoile/Hub par le gate Owner et de l'absence de garde interne suffisante dans premium-requests / star-badge. Droits financiers individuellement délégables incompatibles avec Option A, notamment payments.manage/offres.tarifs/economie.* et updatePlan avec economie.produits seul. CI #2306 : 848/848 tests réussis, 0 échec, 0 ignoré. Diagnostic statique consolidé ; recette sécurité exhaustive encore non validée (tests HTTP par rôle, Render/Neon, restore réel non exécutés). Corrections P0 à proposer après autorisation distincte.

## TASK-022 — Mise à jour de la matrice HTTP (2026-12-02)

- Test ajouté : `test/p0-security-http.test.js`.
- Couvre Premium, Badge Étoile, le filtrage du hub et les notifications Premium avec USER, MODERATOR, ADMIN sans délégation, ADMIN délégué et SUPERADMIN.
- CI #2448 : 856 tests réussis, 0 échec, 0 ignoré ; npm ci et stamp-sw:check réussis.
- Reste à étendre aux 215 routes staff, notamment paiements, remboursements, pièces privées, sanctions et comptes restreints/bannis.

### TASK-022 — Complément P0-08 restauration (2026-12-02)

- Le script `restore-check.sh` vérifie maintenant l'hôte, la base d'administration et un marqueur de base unique avant toute création de base temporaire.
- Il affiche les volumes utilisateurs/profils/annonces/justificatifs/fichiers après restauration.
- Tests simulés de refus hôte/marqueur et de parcours de restauration ajoutés ; test PostgreSQL migration 117 + rollback exact ajouté.
- CI #2470 : 861 pass, 0 fail, 0 skipped ; aucune restauration réelle exécutée.
- Reste : préparer une instance jetable réelle et exécuter un cycle sauvegarde/restauration contrôlé avant de clôturer P0-08.

## TASK-022 — Corrections P0 sécurité (autorisée le 2026-12-02)

- Statut : EN COURS — PR #134 en brouillon.
- Branche : `fix/p0-security-2026-12-02`.
- Autorisation : corrections P0 ciblées sur branche dédiée, sans fusion ni déploiement.
- Périmètre : gates Owner / hub, services Premium et Badge Étoile, droits financiers non délégables, slots SUPERADMIN, MFA fail-closed, migration additive 117 + rollback, tests.
- Preuves obtenues : workflow CI #2424 vert sur le commit code/tests `2db9adf29cb2068adc3fbec9f922e5518815776e` (853 pass, 0 fail, 0 skipped ; npm ci et stamp-sw:check OK), tests PostgreSQL sur base jetable. Restent : matrice HTTP négative/positive par rôle, revue finale des diffs et compatibilité.
- Exclusions toujours actives : aucune fusion, aucun déploiement, aucune migration en production, aucun changement Neon/Render.
- Tâches P0 restantes : matrice HTTP route→OwnerGate→service ; vérification des octrois historiques et régularisation manuelle des comptes SUPERADMIN sans slot ; vérification opérationnelle de MFA_ENCRYPTION_KEY ; décision métier P0-05 sur l'approbation des comptes Agence ; validation juridique/APDP P0-07 ; protection et recette de restauration sur cible jetable P0-08. Ces points ne sont pas clos par la CI.


## TASK-023 — P0-05 : règle de vérification des comptes Agence

- Statut : DÉCISION MÉTIER VALIDÉE — vérifications techniques en cours.
- Décision : Option C ; déclaration Agence possible, état « En attente de vérification » jusqu'à acceptation des justificatifs. Les droits de la catégorie AGENCY exigent demande Agence approuvée + justificatif accepté.
- Autorisation : mise à jour documentaire et tests associés dans le cadre des corrections P0 déjà autorisées ; branche `fix/p0-security-2026-12-02` ; sans fusion ni déploiement.
- État du code : `account-category.js` vérifie déjà `agencyApproved === true` et `agencyVerified === true` ; `monetization.categoriesOf` fournit ces états ; `agency-subscriptions.js` bloque les formules si AGENCY absent. Test unitaire actualisé pour couvrir déclaration seule, approbation seule, justificatif seul et cumul valide.
- Vérifié statiquement : l'écran `advertiser-apply.js` présente l'état RCCM et le blocage des fonctions professionnelles ; `listMine` expose le dernier statut RCCM sans pièce privée. Tests de catégorie et d'accès au service abonnement ajoutés.
- Extension P0-05 — arbitrage propriétaire en attente avant fusion : le dépôt d'un nouveau RCCM suspend-il immédiatement l'ancienne vérification jusqu'au contrôle du nouveau document ? Le comportement strict est présent dans la branche, mais ne fait pas partie de la décision Option C déjà confirmée. L'import CSV/XLSX et les demandes Premium au titre d'une agence exigent la catégorie AGENCY. Les badges publics, pages SEO d'agence, profils, annuaire, règles de contact centralisé et critères de certification Premium exigent aussi les deux validations. Les tests HTTP couvrent /me/agency-plans et /me/import ; tests service couvrent l'approbation, le remplacement du RCCM et le type de demande Premium.
- À faire : recette navigateur, matrice HTTP complète des 215 routes staff et revue des autres usages de `display_role` hors Monetization Manager.
- Hors périmètre : validation juridique du RCCM, recette production, migration ou activation commerciale.

## Précision P0-05 — dernière demande Agence
- La dernière demande AGENCE fait foi : une demande plus récente en attente, refusée ou nécessitant des informations retire la catégorie AGENCY, même si un ancien dossier était approuvé.
- Les surfaces publiques et les fonctions commerciales utilisent le même état serveur : dernière demande approuvée ET RCCM accepté.

## P0-19 — matrice HTTP des routes sensibles
- Couverture ajoutée : documents privés Star Badge (module trust), documents des demandes Agence (module agencies), blacklist (module trust) et annuaire des comptes (module users). Matrice ciblée : USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation correspondante et SUPERADMIN.
- Le service de lecture des pièces AGENCE exige aussi trust.agency_badge au niveau métier, en plus de la revue générale ; un test unitaire confirme qu'un MODERATOR ne peut pas lire le RCCM.
- Les tests HTTP P0 existants couvrent aussi paiements/remboursements, Premium, Star Badge, Requests Hub et notifications.
- Reste ouvert : matrice exhaustive des 215 routes staff, vérification route par route des permissions effectives et des actions destructives. Aucun merge ou déploiement avant clôture.
- Contrôle d'identité commerciale : le nom légal déclaré dans la demande AGENCE est obligatoire et doit correspondre au nom enregistré lors de l'acceptation du RCCM ; une divergence bloque l'approbation.

## Vérification CI du lot P0 (02/12/2026)
- Commit `c528bad3f85f9e4cb749c7992699080eaa56162a` : push #2762 et pull_request #2763 réussis.
- `npm ci` et `npm run stamp-sw:check` réussis ; **885 tests passés, 0 échec** sur chaque workflow.
- P0-05 Option C : tests ciblés passent ; P0-19 : couverture HTTP ciblée passe. La matrice exhaustive de 215 routes, la recette navigateur/Android et les autres points P0 ouverts ne sont pas clos.


## Synchronisation du registre — 03/12/2026
- **PR #134 — corrections P0 sécurité et règle Agence Option C : FUSIONNÉE** dans `main` le 03/12/2026 à 12:22:03 UTC, commit `c9fbe42fb85378f72c1b478e2a210b2087142fca`. CI post-fusion push #2842 : succès. La fusion a été réalisée depuis GitHub par le propriétaire, pas par cette intervention.
- **PR #137 — icônes de récupération de mot de passe : FUSIONNÉE** le 03/12/2026 à 03:16:57 UTC, commit `ac44786c61ed71fee3a85ab8eaae0b39254aec99`.
- La fusion des correctifs P0 ne clôt pas les recettes restantes : matrice exhaustive des 215 routes staff, revue des Superadmin historiques, contrôle opérationnel de MFA_ENCRYPTION_KEY, restauration réelle sur instance jetable, recette navigateur/Android, validation APDP/juridique et vérification de la migration 117 en environnement cible. Aucun de ces points n'est déclaré validé par la seule réussite CI.
- Les statuts plus anciens indiquant PR #134 « en brouillon » ou « non fusionnée » sont historiques et supersédés par cette entrée datée.


## 03/12/2026 — Poursuite audit des 216 endpoints staff
- Corrections P0 antérieures : PR #134 fusionnée, CI post-fusion réussie.
- Branche active `audit/phase-0-staff-routes-2026-12-03`, PR #140 en brouillon.
- Inventaire : 216 endpoints runtime, 215 déclarations statiques (la boucle CSV/PDF d'export des connexions crée deux GET). CI #2857 a d'abord échoué car le test attendait 215 endpoints ; le test a été corrigé à 216 runtime / 215 blocs statiques, nouvelle CI attendue.
- Travail réalisé : test statique/dynamique exigeant exactement 216 endpoints ; vérification renforcée des gardes des services pour les routes sans garde explicite ; lecture du répertoire de comptes réservée à ADMIN délégué `users`/SUPERADMIN, avec sanction de compte conservée dans le module `moderation`.
- Tests HTTP par rôles et test service ajoutés/actualisés ; CI à confirmer.
- Suite : analyser les 138 services appelés individuellement, cartographier les 77 gardes explicites par rôle et tester les modules Owner dont la délégation affichée ne correspond pas aux permissions effectives.


## 03/12/2026 — P0-21 : contrôle des API statistiques
- Les API GET `/staff/stats/*` autorisaient auparavant tout ADMIN possédant `analytics.read` sans vérifier la délégation `report`, contrairement à la navigation UI. Correction préparée : `requireOwnerModule(report)` sur les quatre GET (overview, rankings, advertisers, compare).
- Tests HTTP : USER/MODERATOR/ADMIN sans délégation refusés ; ADMIN avec module report et SUPERADMIN autorisés. Les pondérations restent réservées au SUPERADMIN.
- Reclassification : 81 gardes explicites et 134 gardes service, sur 215 déclarations statiques / 216 endpoints runtime.


## 03/12/2026 — Sécurisation des alertes programmées
- Trois endpoints (`GET /staff/alerts`, `POST /staff/alerts/:id/suspend`, `GET /staff/boost-plans`) autorisaient tout ADMIN par rang sans délégation. Module `alerts` distinct ajouté et exigé côté serveur ; la page UI ne dépend plus de `moderation`.
- `PUT /staff/boost-plans/:id` reste SUPERADMIN-only. Tests HTTP ajoutés pour vérifier ADMIN avec/sans `alerts`, MODERATOR et SUPERADMIN.
- Classification : 84 routes à garde explicite, 131 à garde service.


## 03/12/2026 — EXEC-001 / Option A en application
- Le propriétaire a autorisé l'exécution autonome des corrections réversibles sur branche dédiée ; aucun merge, déploiement ou accès production n'est autorisé.
- ADMIN ne reçoit plus implicitement `trust.agency_badge`, `trust.badge_remove`, `trust.blacklist`, `account.ban`, `audit.read`, `analytics.read` et `contenu.gerer` ; ces permissions sont accordables individuellement par SUPERADMIN. Migration 118 + rollback préparés, jamais exécutés en réel.
- MODERATOR est refusé sur `/staff/owner/access`, mais conserve les routes du module `moderation`.
- Modules staff dédiés ajoutés : `alerts` et `rules` ; la lecture des règles est délégable, leur modification reste SUPERADMIN-only.


## 03/12/2026 — sécurisation Option A et contrôle staff
- ADMIN n'hérite plus des permissions administratives sensibles ; chaque octroi doit être explicite. Migration 118 et rollback préparés, non exécutés.
- Journal d'audit protégé par `audit.read`; lecture des règles par module `rules`; alertes programmées par module `alerts` distinct de `moderation`.
- MODERATOR n'accède pas au shell Owner Center mais conserve les routes moderation prévues ; `requireTrustAccess` différencie Moderator et Admin pour les preuves. Les dossiers AGENCE sont filtrés sans `trust.agency_badge`.
- Les actions de modération (commentaires, signalements, images, alertes) sont désormais sous le module moderation ; badge/blacklist sous trust.
- Inventaire Phase 0 : 91 gardes explicites + 124 gardes service ; 215 déclarations statiques / 216 endpoints runtime.

- P0-16 : alignement des modules Owner Center délégués avec `analytics.read`, `audit.read`, `contenu.gerer` et `moderation.review`, en complément du module. Réglages globaux, finance, sécurité et restauration restent Superadmin-only.
- Classification actuelle après correction : 112 gardes explicites + 103 contrôles de service.


## TASK-024 — Audit approfondi des routes staff (03/12/2026)
- CI #3078, run 47185084636, sur HEAD 0d563e6fd3b5eb721ffcac25f3f753ef12c0241f : 901/901 tests réussis, 0 ignoré ; npm ci et stamp-sw:check réussis.
- Répartition statique : 113 gardes explicites + 102 contrôles au niveau service = 215 déclarations ; 216 endpoints runtime.
- Le test HTTP de pondérations vérifie que la route passe sans erreur jusqu'au service ; le faux limiteur de test expose maintenant hit(), comme le contrat réel.
- PR #140 reste en brouillon. Aucune fusion, migration réelle, opération Render/Neon, déploiement ou recette de production.
- Restent : matrice HTTP exhaustive par rôle/permission, recette navigateur/Android, contrôle opérationnel MFA sans lire le secret, migration 118 en environnement cible après autorisation, restauration jetable et validations APDP/juridiques.


## TASK-021 — suivi CI reprise des alertes (05/12/2026)
- PR #172 : CI initiale en échec sur assertion incorrecte du nouveau test (931/932 réussis). Correction du test poussée sur la branche dédiée, commit `0747ae3345a7ab589e76fcb747c8fba0b2a032e3` ; CI du nouveau commit à confirmer.
- Ne pas fusionner : PR brouillon. Recette PostgreSQL réelle, navigateur mobile/ordinateur et fournisseurs externes toujours ouverts.


## TASK-021 — suivi reprise des alertes (05/12/2026, mise à jour)
- PR #172 : CI verte sur les deux jobs après correction ; 932/932 réussis par job, aucun ignoré.
- PR #173 : test d'intégration PostgreSQL réel ajouté, PR brouillon ; CI en cours. Vérifier `DATABASE_URL_TEST` et le compteur des tests ignorés avant validation.
- Les PR #172 et #173 ne sont pas fusionnées. Recette navigateur mobile/ordinateur et tests des fournisseurs externes encore ouverts.
- Aucun déploiement, migration ou accès à la production.


## TASK-021 — résultat CI PostgreSQL (05/12/2026)
- PR #173 : deux jobs verts ; chacun 932/932 tests réussis, 0 échec, 0 ignoré. Les logs confirment `DATABASE_URL_TEST` et l'exécution du sous-test PostgreSQL (test 82).
- La reprise de la file avec élément réellement inséré en base de test est validée en CI : conservation pendant OFF, notification après ON, aucune duplication au second passage.
- PR #173 reste brouillon, non fusionnée. Restent la recette navigateur mobile/ordinateur, vérification des commandes/liens, effets métier en coupure et tests fournisseurs externes.
- Aucun déploiement, migration ou accès à la production.
