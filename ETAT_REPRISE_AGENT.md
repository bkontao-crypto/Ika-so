# ÉTAT DE REPRISE AGENT — IKA SÔ

Démarrage : `AI_CONTROL/00_START_HERE.md`. Tâche interrompue : `AI_CONTROL/04_HANDOVER/LIVE.md`. Verrou : `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.
Cette fiche ne garde que l'état durable. Le détail historique est dans Git : la version complète d'avant l'allègement est celle du commit `99b6fc3` (ne pas le recopier ici).

**Objectif :** [Cahier d'ordonnance technique](https://github.com/bkontao-crypto/Ika-so/blob/main/CAHIER%20D'ORDONNANCE%20TECHNIQUE_Refonte%20complète%20du%20système%20économique%2C%20commercial%20et%20financier)

## 1. État au 30/11/2026 (UTC)
- Fusionnées le 29/11 : PR n°39 (contacts centralisés), n°41 (serveur des apporteurs, migration 105), n°42 (test abonné Premium), n°43 (écarts des annonces expirées, lot 2), n°44 (écrans des apporteurs), n°45 (activation d'AI_CONTROL), n°49 (journal financier en ajout seul, migration 106, Phase 5 lot 1), n°53 (service et routes de lecture du journal, Phase 5 lot 2), n°54 (écran « Journal financier » du Owner Center, fusionnée à 20h58 UTC, commit `21baddc`). PR n°36 et n°37 fermées sans fusion (socle apporteurs de la PR n°38 conservé, migration 104). L'état de la PR n°40 n'a pas été revérifié.
- Fusionnées avec accord du propriétaire : PR n°59 (TASK-011 étape 1, règles pures `server/lib/split-rules.js`, sans migration) et PR n°60 le 30/11 (correctifs de l'étape 1 ; commit de fusion `024a7ca`). Contrôle `test` de la PR n°60 : 2 contrôles réussis sur `b2a6212`, conclusion relue par l'agent, détail non lu.
- PR n°62 (TASK-011 étape 2, migration 107 : `ika_split_rules` et `ika_split_allocations`, tout inactif et vide) fusionnée le 30/11 par l'agent (claude.ai), sur demande explicite du propriétaire, commit `e4fba2d`. Relue avant fusion : 2 contrôles `test` réussis sur le commit de tête `1718d44` (journal non lu). Son application en production n'est pas vérifiée : elle s'applique au démarrage du serveur.
- TASK-011 étape 3 (service de répartition, migration 108, branchement dans `services/index.js`, origine `SPLIT` du journal, `test/repartition-pg.test.js`) : sur la branche `feature/task-011-service-repartition`, `EN ATTENTE D'APPROBATION` dès l'ouverture de sa PR. **Aucun test n'a été exécuté par l'agent de cette session** (pas d'accès à PostgreSQL) : le contrôle `test` de la PR fera foi. Détail et limites : fiche `AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md`.
- Phase 4 (apporteurs d'affaires) : serveur et écrans sont sur la branche principale. Vérifié en local avant la PR n°44 : `npm test` 716/716 sur PostgreSQL 16, `stamp-sw:check` à jour, recette navigateur réussie. Non vérifié après déploiement ; production non vérifiée.
- Phase 5 lot 1 : la migration 106 (`ika_financial_entries`, déclencheur sur `ika_payments`) est sur la branche principale. Son application en production n'est pas vérifiée : elle s'applique au démarrage du serveur, donc sauvegarde ou branche Neon avant déploiement.
- Phase 5 lot 2 (TASK-008) : lecture du journal en lecture seule (`GET /api/staff/economy/journal` et `/totals`, permission `economie.revenus`) et écran Owner Center « Journal financier » (Superadmin), sans migration. Contrôle `test` de la PR n°54 réussi (déclaré par le propriétaire, non relu par l'agent). Vérifié en local : `npm test` 730/730, recette navigateur complète ; débordement en largeur corrigé par TASK-010 (731/731). Non vérifié : production. Voir `docs/JOURNAL_FINANCIER.md`.
- Dernière migration sur la branche principale : 107 (PR n°62). Sur la branche de l'étape 3 : 108. Prochaine migration libre après elles : 109, à revérifier dans `migrations/` et dans les PR ouvertes avant de la nommer.
- Aucune tâche de code autre que l'étape 3 de TASK-011 n'est autorisée à ce jour. Les tâches proposées sont dans `AI_CONTROL/03_TASKS/TASK_BACKLOG.md`.

## 2. Décisions acquises du propriétaire
- Socle apporteurs de la PR n°38 (migration 104) conservé ; la PR n°37 est écartée.
- Première livraison de la Phase 4 : propriétaire apporté et agence cliente. Conflit entre apporteurs : le premier gagne. Validité d'une attribution : 30 jours par défaut, réglable.
- Phase 5 : découpage en lots, du moins risqué au plus risqué ; lot 2 = lecture du journal et écran Owner Center, sans migration (réalisé).
- TASK-011 : décisions du 29/11 (arrondi à IKA SÔ, montant brut, reprise au remboursement, ventilation à part, circuit propre des apporteurs, rien d'activé par défaut) et du 30/11 (type de bénéficiaire ajouté à la règle, migration 108 ; une répartition qui échoue ne bloque jamais le paiement).

## 3. Points ouverts (décisions du propriétaire)
- Phase 4 : où placer le lien vers `#/apporteur` (aucune entrée de menu) ; inscription via Google, le lien `/?ref=CODE` n'est pas capturé (le prospect peut saisir le code) ; texte du règlement, pièces justificatives, barème appliqué (pays de l'apporteur pour un propriétaire, de la commande pour une agence) ; noms des permissions du programme avec le système `economie.*`.
- Phase 3B : « abonnement actif » = Premium en cours, y compris accordé à la main ; période à partir de la validation ; retour dans le quota après la période ; crédit gardé si refus ; mise à la une = une annonce par achat ; un crédit d'abonnement utilisé garde sa durée entière et n'est pas rendu si l'annonce est retirée.
- Constats non modifiés : le plafond ne compte pas les annonces programmées ; deux envois simultanés peuvent passer sur la dernière place gratuite ; paiements en XOF seulement ; abonnements : avantages agences (§5.2) et états suspendu, résilié, expirant non gérés ; sponsoring par emplacement (§6.2) non géré.
- Journal financier : `provider_ref` d'un remboursement saisi par l'équipe avant la confirmation du fournisseur reste vide (le journal est en ajout seul) ; l'écran l'affiche « non renseignée » ; le corriger demanderait un nouveau type d'écriture, à décider pour un lot ultérieur.
- Journal financier, écran : entrée de menu réservée au Superadmin (un admin délégué `economie.revenus` n'a pas l'entrée, l'API l'accepte) : décider d'un module délégable ou non ; aucun index sur `entry_type`, `currency` ni `beneficiary` (index = migration, niveau C, seulement si la lenteur apparaît).
- Répartition (étape 3) : les conditions `categories` des règles ne sont pas évaluées (une règle qui en porte ne se déclenche pas) ; le réglage `revenue_split` n'a pas d'écran avant l'étape 4 ; les paiements non répartis après un échec se reprennent par `services.revenueSplit.replay(id)`, pas encore exposé.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6.
- Anciennes branches à supprimer par le propriétaire (existence non revérifiée) : `feature/publication-payante`, `feature/abonnement-ouvre-publication`, `feature/economie-phase-2`, ainsi que les branches de PR déjà fusionnées.
- Fiche distincte `ETAT_REPRISE_AGENT (Correction des ecarts des annonces expired).md` : suivi propre aux annonces expirées, en-tête périmé (PR du lot 2 fusionnée, n°43). Conservée telle quelle ; sort à décider (garder, renvoi, archivage).
- Réglages GitHub et choix d'autonomie des agents : `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md` et `AI_CONTROL/06_GITHUB/GITHUB_WORKFLOW.md`.

## 4. Prochaine tâche
Lire le contrôle `test` de la PR de l'étape 3 de TASK-011 ; s'il est réussi, le propriétaire fusionne (ou demande à l'agent de le faire). Ensuite, étape 4 (écran Owner Center « Règles de répartition » : versions, simulation, interrupteur, ventilation, rejeu), à autoriser séparément. Lots suivants, chacun à proposer séparément : commissions partenaires vers le journal et portefeuille en lecture, retraits, transactions immobilières.

## 5. Fichiers à consulter
`AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md` ; `server/services/revenue-split.js` ; `server/lib/split-rules.js` ; `server/services/financial-journal.js` ; `docs/JOURNAL_FINANCIER.md` ; `docs/PHASE_4_APPORTEURS.md` ; migrations 104 à 108 ; `SUIVI_EXECUTION.md` (tableau « Système économique ») ; `ARCHITECTURE_MONETISATION.md` (§9 à §11).

## 6. Instructions permanentes
- Avant toute modification : vérifier la branche principale, les PR ouvertes et les branches ; ne pas refaire un travail déjà fusionné.
- Retours arrière de migration du plus récent au plus ancien : 108, 107, 106 (avant 101 et 100 : elle lit `ika_payments.currency` et `order_id`, voir `scripts/rollback/LISEZ-MOI.md`), 105, 104, 103, 102, 101, 100, 099, 098, 097. Les scripts 107 et 108 sont dans `scripts/rollback/`.
- Rien sur la branche principale, la base de production ou Render sans autorisation.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check` (sans effet si seuls des fichiers hors de la liste `SHELL` de `public/sw.js` changent, comme `public/js/owner/`).
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Conflit dans cette fiche : ne pas le résoudre dans l'éditeur web ; mettre la branche à jour depuis la branche principale puis réécrire en gardant le contenu des deux côtés.
- Questions au propriétaire : formulaire à choix avec des réponses suggérées.
