# Registre des autorisations

Consigner chaque autorisation importante avec :
- tâche et périmètre exact ;
- date et formulation de l'accord ;
- niveau d'accord (A, B ou C, voir `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md`) ;
- opérations autorisées ;
- exclusions explicites ;
- éventuelle date d'expiration ou condition.

Une autorisation ne s'étend pas automatiquement à une autre tâche, à la production ou à une migration. Elle ne vaut fusion que pour une tâche accordée au niveau B.

## Autorisations accordées

### TASK-000 : activation du système AI_CONTROL
- Date : 2026-11-29.
- Formulation : mission d'initialisation (audit puis arrêt, aucune modification avant accord) ; après le rapport d'audit et la proposition « option B révisée », réponse de l'utilisateur : « faites toutes vos recommandations ».
- Opérations autorisées : créer une branche dédiée, modifier ou créer les fichiers de documentation et de modèles listés dans la PR, ouvrir une PR en brouillon, lire l'état du CI.
- Exclusions explicites : aucune fusion ; aucune modification de `.github/workflows/ci.yml` (la recommandation `permissions: contents: read` reste à autoriser séparément) ; aucun code applicatif ; aucune migration ; aucune opération sur la production, Neon ou Render ; `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md` et `README.md` non modifiés.
- Condition : aucun autre agent actif pendant l'exécution. L'utilisateur ne l'a pas confirmé explicitement ; l'agent a constaté que la branche principale n'avait pas changé entre l'audit et la création de la branche (commit `50ff2d1`).
- Expiration : à la fusion ou à la fermeture de la PR de TASK-000.
- État : expirée le 2026-11-29 (PR n°45 fusionnée par l'utilisateur à 18h28 UTC).

### TASK-005 : clôture de TASK-000 et alignement des fiches de suivi
- Date : 2026-11-29.
- Formulation : après le rapport d'audit de la session, réponse de l'utilisateur au formulaire : « Plan complet (points 1 à 6) », confirmée ensuite par « je choisis votre plan de correction proposé (documentation uniquement) ».
- Niveau : A.
- Opérations autorisées : créer la branche dédiée, modifier `CURRENT_TASK.md`, `TASK_BACKLOG.md`, `APPROVALS.md`, `DECISION_LOG.md` et `ETAT_REPRISE_AGENT.md`, ouvrir une PR, lire l'état du CI.
- Exclusions explicites : aucune fusion ; aucune suppression de fichier (le second fichier de reprise est conservé tel quel) ; aucune modification de `ci.yml`, du code, des migrations, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : la branche principale était inchangée au commit `1251a2e` à la création de la branche, et aucune autre PR n'était ouverte.
- Expiration : à la fusion ou à la fermeture de la PR de TASK-005.
- État : expirée le 2026-11-29 (PR n°46 fusionnée à 18h45 UTC).

### TASK-006 : carte de relais, fiche de reprise allégée, niveaux d'accord A/B/C
- Date : 2026-11-29.
- Formulation : réponse de l'utilisateur au formulaire : « Relais (points 1, 2, 4) + niveaux A/B/C », après la proposition détaillée de l'agent (carte de relais, commits fréquents, fiche allégée, trois niveaux d'accord dont la fusion par l'agent après contrôle `test`).
- Niveau : A. Cette autorisation vise explicitement la modification de la règle de fusion pour y introduire le niveau B.
- Opérations autorisées : créer la branche dédiée ; créer `AI_CONTROL/04_HANDOVER/LIVE.md` et `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md` ; modifier `00_START_HERE.md`, `WORKING_RULES.md`, `GITHUB_WORKFLOW.md`, `CURRENT_HANDOVER.md`, `AGENTS.md`, `PROMPT_DEMARRAGE_AGENT.md` ; alléger `ETAT_REPRISE_AGENT.md` (le détail reste dans l'historique Git) ; mettre à jour le suivi ; ouvrir une PR.
- Exclusions explicites : aucune fusion ; le niveau B n'est accordé à aucune tâche par cette autorisation (il se donnera tâche par tâche) ; aucun réglage GitHub (protections, jeton, suppression automatique des branches : à faire par le propriétaire) ; aucune modification de `ci.yml`, du code, des migrations, de la production, de Neon ou de Render ; aucune suppression de fichier.
- Condition : branche empilée sur celle de TASK-005, car la PR n°46 n'est pas fusionnée ; aucun autre agent actif (vérifié : seule la PR n°46 était ouverte).
- Expiration : à la fusion ou à la fermeture de la PR de TASK-006.
- État : expirée le 2026-11-29 (PR n°47 fusionnée à 18h52 UTC).

### TASK-007 : corrections des fiches de suivi
- Date : 2026-11-29.
- Formulation : « CORRIGER TASK-007 », après la proposition de l'agent (état courant, phrase sur le jeton, avertissement Render).
- Niveau : C (modification de fichiers de règles d'AI_CONTROL).
- Opérations autorisées : créer la branche dédiée, corriger la documentation de suivi et de règles concernée, ouvrir une PR, lire l'état du CI.
- Exclusions explicites : aucune fusion ; aucune suppression de branche ou de fichier ; aucune modification de `ci.yml`, du code, des migrations, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, branche principale au commit `4279726`.
- Expiration : à la fusion ou à la fermeture de la PR de TASK-007.
- État : expirée le 2026-11-29 (PR n°48 fusionnée à 19h36 UTC, constat de TASK-009).

### TASK-002 lot 1 : correction du contrôle `test` de la PR n°49 (journal financier, migration 106)
- Date : 2026-11-29.
- Formulation : « CORRIGER TASK-002 lot 1 : journal financier », puis « oui » à la correction proposée après analyse du journal d'échec du contrôle `test`, puis « oui » aux deux points restants (ordre des retours arrière, `provider_ref` du remboursement).
- Niveau : C (la PR porte une migration) : l'utilisateur fusionne.
- Opérations autorisées : écrire sur la branche `feature/task-002-journal-financier` ; corriger le bloc `finally` de `test/journal-financier-pg.test.js` ; documenter l'ordre des retours arrière et la limite de `provider_ref` (commentaires et `LISEZ-MOI.md`) ; mettre à jour `CURRENT_TASK.md`, `LIVE.md` et ce registre ; lire l'état du CI.
- Exclusions explicites : aucune fusion ; SQL exécutable de la migration 106 et script de retour arrière inchangés ; correction réelle de `provider_ref` non faite (nouveau type d'écriture, lot ultérieur) ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : la PR n°49 a été créée par une autre session (commit `d7e52ec`, 19h47 UTC) sans fiche de relais ; reprise sur demande explicite de l'utilisateur.
- Expiration : à la fusion ou à la fermeture de la PR n°49.
- État : expirée le 2026-11-29 (PR n°49 fusionnée par l'utilisateur à 20h04 UTC).

### TASK-008 (préparation) : fiche de tâche du lot 2 de TASK-002 et clôture du lot 1 dans les fiches de suivi
- Date : 2026-11-29.
- Formulation : « préparez la prochaine tâche selon le cahier d'ordonnance », puis réponses au formulaire : « Lot 2 : lecture du journal + écran (sans migration) » et « Oui : PR de documentation (statut À PROPOSER) ».
- Niveau : A (documentation seule).
- Opérations autorisées : créer la branche dédiée ; créer `AI_CONTROL/03_TASKS/TASK-008_JOURNAL_LECTURE.md` ; mettre à jour `TASK_BACKLOG.md`, `CURRENT_TASK.md`, `LIVE.md`, `ETAT_REPRISE_AGENT.md` (état après la fusion de la PR n°49, 106 en tête des retours arrière) et ce registre ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion ; **l'exécution de TASK-008 n'est pas autorisée** (aucun code, aucune route, aucun écran, aucune migration) ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, PR n°49 fusionnée à 20h04 UTC, branche principale au commit `2da64b7` à la création de la branche.
- Expiration : à la fusion ou à la fermeture de la PR de documentation de TASK-008.
- État : expirée le 2026-11-29 (PR n°50 fusionnée à 20h16 UTC).

### TASK-009 : resynchronisation des fiches de suivi après les PR n°48 à 50
- Date : 2026-11-29.
- Formulation : « CORRIGER TASK-009 », après le rapport de vérification de la mise en place et la correction proposée (trois points).
- Niveau : A (documentation seule) : l'utilisateur fusionne.
- Opérations autorisées : créer la branche `docs/task-009-resync-fiches` ; remettre 103 et 102 dans la liste des retours arrière de `ETAT_REPRISE_AGENT.md` §6 ; remettre `LIVE.md` et `CURRENT_TASK.md` à « aucune tâche active » ; corriger `TASK_BACKLOG.md` (TASK-007 fusionnée, TASK-008, TASK-009) ; mettre à jour ce registre ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion ; aucune suppression de branche ou de fichier ; hors périmètre : `ci.yml` (TASK-003), fichiers hors système à la racine, fiche distincte des annonces expirées, code, migrations, production, Neon, Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, branche principale au commit `14dc6c5` à la création de la branche.
- Expiration : à la fusion ou à la fermeture de la PR de TASK-009.
- État : expirée le 2026-11-29 (PR n°51 fusionnée à 20h31 UTC).

### TASK-008 (exécution) : lecture du journal financier et écran Owner Center
- Date : 2026-11-29.
- Formulation : « CORRIGER TASK-008 » (première session, verrou et serveur), puis « CONTINUER TASK-008 » (écran). Le propriétaire a ensuite fusionné les PR n°53 et n°54 et confirmé que le contrôle `test` de la PR n°54 était réussi.
- Niveau : A (aucune migration, aucun workflow, aucune dépendance) : l'utilisateur fusionne.
- Opérations autorisées : créer les branches de la tâche ; service et routes de lecture du journal ; écran Owner Center et entrée de menu ; tests ; `docs/JOURNAL_FINANCIER.md` ; fiches de suivi ; ouvrir les PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion par l'agent ; aucune écriture, correction, suppression ni export du journal ; aucune répartition, commission, portefeuille ni retrait ; aucune migration (index compris) ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte au démarrage de la session écran, branche principale au commit `d9d9efb`.
- Expiration : à la fusion de la PR de clôture documentaire (branche `docs/task-008-cloture`).
- État : code fusionné (PR n°53 à 20h49 UTC, PR n°54 à 20h58 UTC). Clôture documentaire en attente de fusion.

### TASK-010 : correctif du débordement de l'écran Journal financier
- Date : 2026-11-29, vers 21h30 UTC.
- Formulation : après la recette navigateur de TASK-008, formulaire « La correction tient en une ligne dans v-journal.js, sans migration. Que fait-on ? », réponse « Corriger maintenant ». Auparavant, à la même session : « Fusionner la PR de clôture de TASK-008 toi » (PR n°55, fusionnée à 21h17 UTC après 2 contrôles `test` réussis).
- Niveau : A : l'utilisateur fusionne.
- Opérations autorisées : branche `fix/task-010-journal-debordement` ; modifier `public/js/owner/v-journal.js` (bloc du tableau) et `test/journal-ecran.test.js` ; mettre à jour les fiches de suivi ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion ; aucune autre vue ni CSS commun ; aucun serveur, migration, `ci.yml`, production, Neon ou Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, verrou « aucune tâche active », branche principale au commit `b2c5472`.
- Expiration : à la fusion ou à la fermeture de la PR de TASK-010.

### TASK-011 (préparation) : fiche du lot 3 de TASK-002 (moteur de répartition)
- Date : 2026-11-29, vers 21h30 UTC.
- Formulation : formulaire « Lot 3 de la Phase 5 (moteur de répartition, migration 107) : que voulez-vous que je prépare ? », réponse « Fiche À PROPOSER ».
- Niveau : A (documentation seule).
- Opérations autorisées : branche `docs/task-011-fiche-repartition` ; créer `AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md` ; ouvrir une PR.
- Exclusions explicites : aucune fusion ; **l'exécution de TASK-011 n'est pas autorisée** (aucun code, aucune migration ; niveau C à accorder séparément).
- Expiration : à la fusion ou à la fermeture de la PR de la fiche.

### TASK-011 : décisions de règles du moteur de répartition
- Date : 2026-11-29, vers 21h40 UTC.
- Formulation : réponses du propriétaire au formulaire des 6 questions de la fiche TASK-011 : 1) restes d'arrondi à IKA SÔ ; 2) répartition sur le montant brut ; 3) remboursement : parts reprises au prorata ; 4) parts affichées en ventilation à part, totaux du journal calculés sur encaissements et remboursements ; 5) commissions d'apporteurs : circuit propre, journal au lot 4 ; 6) aucun produit activé par défaut, activation produit par produit par le Superadmin.
- Portée : décisions de conception seulement. **L'exécution de TASK-011 reste non autorisée** (niveau C à accorder pour l'étape 1, puis pour l'étape 2 avec la migration 107).
- Report dans le dépôt : PR de documentation de la branche `docs/task-011-decisions`, sur demande du propriétaire (« tu peux le faire ? »).

### TASK-011 étape 1 : règles pures du moteur de répartition
- Date : 2026-11-29, 21h52 UTC.
- Formulation : « CONTINUER TASK-011 étape 1 : je code les règles de calcul et leurs tests, puis j'ouvre une PR que vous fusionnerez ».
- Niveau : A (aucune migration, aucun workflow, aucune dépendance) : l'utilisateur fusionne.
- Opérations autorisées : branche `feature/task-011-regles-repartition` ; créer `server/lib/split-rules.js` et `test/split-rules.test.js` ; mettre à jour les fiches de suivi ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion sans accord ; aucune base de données, migration, service, route ni écran ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, verrou « aucune tâche active », branche principale au commit `8cb12e5`.
- Expiration : à la fusion ou à la fermeture de la PR de l'étape 1.
- État : expirée le 2026-11-30 (PR n°59 fusionnée, commit de fusion `ae69d81`, par Claude (claude.ai) sur demande explicite du propriétaire : « Faites la fusion toi-même ». Vérifié avant la fusion : 2 contrôles `test` réussis sur le SHA de tête `283b353`, diff sans migration, workflow ni dépendance, branche à jour avec `main`, aucune autre PR ouverte ; fusion en commit de fusion avec `expectedHeadSha`).

### TASK-011 correctifs de l'étape 1 : validation des conditions, tri binaire, motif « plafond nul »
- Date : 2026-11-30.
- Formulation : réponse du propriétaire au formulaire « Que décidez-vous pour TASK-011 ? » : « Vous fusionnez la PR n°59, puis je corrige les points 1 à 3 sur une nouvelle branche (niveau A) » ; fusion de la PR n°59 à sa demande explicite ; création de la PR n°60 validée par lui (bouton « Submit »).
- Niveau : A (aucune migration, aucun workflow, aucune dépendance).
- Opérations autorisées : branche `fix/task-011-regles-validation` ; modifier `server/lib/split-rules.js` et `test/split-rules.test.js` (3 correctifs, 3 tests) ; mettre à jour les fiches de suivi ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion de la PR n°60 par l'agent sans nouvel accord explicite ; hors périmètre : étape 2 (migration 107, niveau C), suivi du cumul des remboursements et normalisation des doublons de bénéficiaires (à traiter avec le service de l'étape 3) ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte à la création de la branche, branche principale au commit `ae69d81`.
- Preuves : 2 contrôles `test` réussis sur le commit `19cb8f6` (code et tests), relus par l'agent ; l'agent n'a pas lancé `npm test` lui-même ; les commits suivants ne touchent que des fiches de suivi.
- Expiration : à la fusion ou à la fermeture de la PR n°60.
- État : expirée le 2026-11-30 (PR n°60 fusionnée, commit de fusion `024a7ca`, par Claude (claude.ai) sur demande explicite du propriétaire : « Continuez et fusionne ». Vérifié avant la fusion : 2 contrôles `test` réussis sur le SHA de tête `b2a6212`, aucune autre PR ouverte ; fusion en commit de fusion avec `expectedHeadSha`).

### TASK-011 clôture documentaire (après la PR n°60)
- Date : 2026-11-30.
- Formulation : « Prochaine tâche » après la proposition de l'agent (fiches périmées : `LIVE.md`, backlog, `ETAT_REPRISE_AGENT.md`) ; création de la PR n°61 par le propriétaire, qui a demandé la fusion (« C'est fait et fusionne »).
- Niveau : A (documentation seule).
- Opérations autorisées : branche `docs/task-011-cloture` ; corriger `LIVE.md`, `CURRENT_TASK.md`, la ligne TASK-011 et le tableau « Agents » du backlog, `ETAT_REPRISE_AGENT.md` ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucun code, aucune migration ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, branche principale au commit `024a7ca`.
- Expiration : à la fusion de la PR n°61.
- État : expirée le 2026-11-30 (PR n°61 fusionnée, commit de fusion `0be8804`, par Claude (claude.ai) sur demande explicite ; 2 contrôles `test` réussis sur le SHA de tête `8012b3d`).

### TASK-011 étape 2 : migration 107 (règles et répartitions)
- Date : 2026-11-30.
- Formulation : « Prochaine tâche je vous autorise », puis réponse au formulaire de confirmation « Autorisez-vous TASK-011 étape 2 : migration 107 (tables ika_split_rules et ika_split_allocations, retour arrière, interrupteur désactivé par défaut), sans déploiement ni fusion par moi ? » : « Oui, niveau C accordé ».
- Niveau : C (la PR porte une migration) : le propriétaire fusionne ; sauvegarde ou branche Neon avant tout déploiement.
- Opérations autorisées : branche `feature/task-011-migration-107` ; créer `migrations/107_repartition_revenus.sql`, `scripts/rollback/107_repartition_revenus_down.sql` et `test/split-rules-pg.test.js` ; mettre à jour les fiches de suivi et ce registre ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion par l'agent sans nouvel accord explicite ; aucun déploiement ; aucun service, route, écran ni écriture au journal (étapes 3 et 4) ; aucune modification de `ci.yml`, de la production, de Neon ou de Render ; aucune règle insérée (tout inactif par défaut).
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, branche principale au commit `0be8804`, dernière migration 106, 107 libre.
- Preuves : voir `LIVE.md` et la fiche TASK-011 (essais locaux sur PostgreSQL 16 ; contrôle `test` de la PR à lire).
- Expiration : à la fusion ou à la fermeture de la PR de l'étape 2.

### TASK-011 étape 3 : service du moteur de répartition et écriture des parts au journal
- Date : 2026-11-30, 11h07 UTC.
- Formulation : « Fusion et je vous autorise l'étape 3 » (fusion de la PR n°63 faite par l'agent sur cet accord).
- Niveau : A (aucune migration : l'origine du journal est un texte libre ; aucun workflow ; aucune dépendance) : l'utilisateur fusionne.
- Opérations autorisées : branche `feature/task-011-etape3-service` ; créer `server/services/revenue-split.js` ; le brancher dans `orders.js` et `services/index.js` ; adapter les totaux du journal ; normaliser les doublons dans `split-rules.js` ; libellé « Répartition » ; tests ; fiches ; ouvrir une PR ; lire le CI.
- Exclusions explicites : aucune fusion sans accord ; aucune migration, route ni écran (étape 4) ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, verrou « aucune tâche active », branche principale au commit `eb9a47b`.
- Expiration : à la fusion ou à la fermeture de la PR de l'étape 3.

### TASK-011 étape 4 : routes et écran Owner Center « Règles de répartition »
- Date : 2026-11-30, 11h27 UTC.
- Formulation : « fusion et j'autorise l'étape 4 » (fusion de la PR n°64 faite par l'agent sur cet accord).
- Niveau : A (aucune migration, aucun workflow, aucune dépendance) : l'utilisateur fusionne.
- Opérations autorisées : branche `feature/task-011-etape4-ecran` ; routes `server/routes/economy-split.js` et montage ; compléments de `revenue-split.js` ; écran `public/js/owner/v-split.js`, menu, ventilation dans l'écran du journal ; tests ; fiches ; PR ; lecture du CI.
- Exclusions explicites : aucune fusion sans accord ; aucune migration ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, verrou « aucune tâche active », branche principale au commit `894c06f`.
- Expiration : à la fusion ou à la fermeture de la PR de l'étape 4.

### TASK-012 : fiche À PROPOSER du lot 4 de la Phase 5 (portefeuilles), documentation seule
- Date : 2026-11-30.
- Formulation : « Ouvre le PR de documentation et fusionne » (après le formulaire de décisions : découpage lecture seule d'abord, commissions d'apporteurs au journal à la validation avec migration 108, reprise unique de l'historique, « oui aux propositions » pour les autres questions).
- Niveau : A (documentation seule : aucune migration, aucun workflow, aucune dépendance) ; fusion demandée explicitement par le propriétaire.
- Opérations autorisées : branche `docs/task-012-fiche-portefeuilles` ; fiche `TASK-012_PORTEFEUILLES.md`, `APPROVALS.md`, `LIVE.md`, `CURRENT_TASK.md` ; PR ; fusion de cette PR seule. La ligne du backlog n'est pas dans cette PR.
- Exclusions explicites : aucun code, aucune migration (la 108 n'est pas créée), aucune autorisation de l'étape 1 ni des suivantes ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, verrou « aucune tâche active », branche principale au commit `5b31902`.
- Expiration : à la fusion de cette PR. L'étape 1 de TASK-012 reste à autoriser séparément.

### TASK-012 étape 2 : commissions d'apporteurs au journal (migration 108)
- Date : 2026-11-30.
- Formulation : réponse au formulaire « Quelle tâche autorisez-vous ? » : « TASK-012 étape 2 (migration 108 éventuelle, niveau C) ».
- Niveau : C (migration) : le propriétaire fusionne ; sauvegarde ou branche Neon avant tout déploiement.
- Opérations autorisées : branche `feature/task-012-etape2-journal` ; migration 108 et son retour arrière ; service, route d'interrupteur, tests, documentation, fiches ; PR ; lecture du CI.
- Exclusions : aucune fusion par l'agent ; aucun déploiement ; ni écran de portefeuille (étape 3) ni reprise d'historique (étape 4) ; aucune modification de `ci.yml`, de la production, de Neon ou de Render.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, verrou libre, branche principale au commit `0f4f944`, dernière migration 107.

### TASK-013 : resynchronisation des fiches de suivi et proposition de la suite de l'ordonnance
- Date : 2026-11-30.
- Formulation : « ok fait les 2 », après l'état des lieux comparé au cahier d'ordonnance et la proposition de l'agent de mettre les fiches de suivi en ordre et de proposer la suite.
- Niveau : A (documentation seule : aucun code, aucune migration, aucun workflow, aucune dépendance) : le propriétaire fusionne.
- Opérations autorisées : branche `docs/task-013-resync-ordonnance` ; corriger `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md` (tableau « Système économique »), `TASK_BACKLOG.md` (ligne TASK-012, lignes TASK-013 à TASK-018), `CURRENT_TASK.md`, `LIVE.md` et ce registre ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion par l'agent ; aucun code, aucune migration, aucune modification de `ci.yml`, de la production, de Neon ou de Render ; fiches TASK-011 et TASK-012 inchangées ; script de reprise non exécuté ; TASK-014 à TASK-018 non autorisées (statut `À PROPOSER`) ; formulations d'accord de TASK-012 étapes 1, 3 et 4 non consignées ici : à confirmer par le propriétaire.
- Condition : aucun autre agent actif. Vérifié : aucune autre PR ouverte, branche principale au commit `4b081ac` à la création de la branche.
- Preuves : 2 contrôles `test` réussis sur le SHA de tête `9ff4cca` de la PR n°76 (conclusion relue via l'API, détail non lu) ; aucun `npm test` lancé par l'agent ; les résultats chiffrés repris du backlog et de `SUIVI_EXECUTION.md` ne sont pas revus par l'agent.
- Expiration : à la fusion ou à la fermeture de la PR n°76.

### TASK-014 (préparation) : fiche de tâche du lot 5 de la Phase 5 (retraits), documentation seule
- Date : 2026-12-01 (UTC).
- Formulation : « Je choisir le lot suivant TASK-014 (retraits) », puis « les 2 avec interupteur » (mode de paiement : manuel contrôlé et via l'API du fournisseur, chacun avec son interrupteur), puis réponses au formulaire : « Écrire la fiche TASK-014 (PR de documentation, niveau A, sans code) » et découpage « Étape 1 : demande et contrôle du solde ; étape 2 : validation et exécution ».
- Niveau : A (documentation seule : aucun code, aucune migration, aucun workflow, aucune dépendance) : le propriétaire fusionne.
- Opérations autorisées : branche `docs/task-014-fiche-retraits` ; créer `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md` ; mettre à jour `CURRENT_TASK.md`, `LIVE.md` et ce registre ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion par l'agent ; **l'exécution de TASK-014 n'est pas autorisée** (aucun code, aucune route, aucun écran, aucune migration : la 109 n'est pas créée ; aucune écriture `PAYOUT`) ; la ligne TASK-014 du backlog n'est pas modifiée par cette PR ; aucune modification de `ci.yml`, de la production, de Neon ou de Render ; les 9 questions de la fiche restent sans réponse.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, branche principale au commit `cf8f1a0` (PR n°76 fusionnée) à la création de la branche.
- Expiration : à la fusion ou à la fermeture de la PR de la fiche. L'étape 1 de TASK-014 (niveau C probable) reste à autoriser séparément.

### Suivi de TASK-014 : resynchronisation des fiches après la fusion de la PR n°77, documentation seule
- Date : 2026-12-01 (UTC).
- Formulation : « CORRIGER suivi TASK-014 : une petite PR de documentation seule (niveau A) pour mettre ces fiches à jour ».
- Niveau : A (documentation seule) : le propriétaire fusionne.
- Opérations autorisées : branche `docs/task-014-suivi` ; mettre à jour la fiche TASK-014, le backlog, `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `CURRENT_TASK.md`, `LIVE.md` et ce registre ; ouvrir une PR ; lire l'état du CI.
- Exclusions explicites : aucune fusion par l'agent ; aucun code, aucune migration, aucune modification de `ci.yml`, de la production, de Neon ou de Render ; l'étape 1 de TASK-014 n'est pas autorisée ; réponses aux 9 questions inchangées.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, branche principale au commit `223ad44` à la création de la branche.
- Expiration : à la fusion ou à la fermeture de la PR.

### TASK-014 étape 1 : demandes de retrait et contrôle du solde
- Date : 2026-12-01 (UTC).
- Formulation : « CONTINUER TASK-014 étape 1 ».
- Niveau : C (migration 109) : l'agent prépare la PR, le propriétaire fusionne par son clic.
- Opérations autorisées : branche `feature/task-014-etape1-demandes` ; migration 109 additive et son retour arrière ; service, routes, interrupteur général des retraits coupé par défaut, seuils par devise, permission `economie.retraits` ; tests ; documentation ; fiches de suivi ; ouvrir la PR ; lire le CI.
- Exclusions explicites : aucune fusion par l'agent ; aucun versement, aucune écriture au journal financier (étape 2) ; aucun écran (étape 3) ; aucun mode via l'API (étape 4) ; aucune modification de la production, de Neon, de Render ni de `ci.yml` ; aucune dépendance ajoutée.
- Condition : aucun autre agent actif. Vérifié : aucune PR ouverte, branche principale au commit `90c2d58`.
- Expiration : à la fusion ou à la fermeture de la PR.

### Clôture d'exécution — TASK-014 étape 2
- Réalisation : code livré et fusionné dans `main` par les PR n°83 (migration 110, service et règles) et n°85 (routes complémentaires et correctif de transition).
- Contrôles : CI des PR n°83 et n°85 réussie ; CI de `main` réussie sur le commit `169530ab35a2323f2172d51c5869d69446627fc7` (2026-12-01 03:48 UTC). Aucun nombre de tests n'est avancé ici ; aucun test local n'a été exécuté dans cette session.
- PR n°81 : brouillon redondant limité aux fichiers de verrou/relais/autorisation ; fermée sans fusion.
- Exclusions respectées : aucun paiement réel, aucune activation, aucun déploiement ni changement de production.

### TASK-014 étape 3 : écrans des retraits
- Date : 2026-12-01 (UTC).
- Formulation : « CONTINUER TASK-014 étape 3 (écrans) ».
- Niveau : A (aucune migration, aucune route serveur nouvelle, aucune dépendance, aucun changement de workflow).
- Opérations autorisées : poursuivre la branche `feature/task-014-etape3-ecrans` ; écrans Owner Center « Retraits » et espace de l'apporteur « Mes retraits » ; formats d'affichage ; branchement du menu ; tests ; documentation et fiches de suivi ; ouvrir/mettre à jour la PR et lire le CI.
- Exclusions explicites : aucune fusion par l'agent ; aucune modification de `server/`, aucune migration, aucun changement de `public/sw.js`, `.github/workflows/`, `package.json` ou `package-lock.json` ; aucune activation des retraits, aucun paiement réel, aucune action sur la production, Neon ou Render ; étape 4 (API fournisseur) non autorisée.
- Condition : branche dédiée déjà ouverte en PR n°90 ; poursuivre exclusivement cette branche et vérifier l'absence d'autre agent écrivain avant les prochains commits.
- Expiration : à la fusion ou à la fermeture de la PR n°90.


### TASK-014 étape 4 : intégration API PayDunya — Orange Money Mali
- Date : 2026-12-01 (UTC).
- Formulation : « oui », en réponse à la proposition de retenir PayDunya, avec Orange Money Mali en automatique et Wave/Moov en manuel.
- Niveau : C (modification serveur et migration additive probable) ; préparation d'une PR, fusion réservée au propriétaire.
- Opérations autorisées : branche `feature/task-014-etape4-paydunya` ; adaptateur PayDunya PUSH côté serveur ; initiation, soumission et vérification du statut ; stockage des identifiants fournisseur et de l'état de traitement ; routes staff sécurisées ; tests automatisés simulant l'API ; documentation et fiches de suivi ; ouvrir une PR et lire le CI.
- Restrictions : Orange Money Mali uniquement via API ; Wave et Moov restent en exécution manuelle ; `payout_provider` et `payouts` restent coupés par défaut ; aucun secret dans le dépôt ; aucun paiement réel ni appel réseau de paiement réel ; aucun déploiement, aucune modification de Render, Neon ou production ; aucune fusion par l'agent.
- Règle d'argent : aucun statut `PENDING` ou `CREATED` ne crée d'écriture `PAYOUT`. Seul un statut `SUCCESS` confirmé par interrogation serveur PayDunya peut déclencher l'exécution financière, une seule fois, avec référence fournisseur unique. Une notification callback seule ne suffit jamais.
- Condition : branche dédiée créée depuis `main` au commit `f918303a85a3b4531dec1499cc67ba27a4e586fd`, aucune PR ouverte ni autre agent actif constaté.
- Expiration : à la fusion ou à la fermeture de la PR.


### TASK-015 — transactions immobilières et commissions (développement)
- Date : 2026-12-01 (UTC).
- Formulation : après autorisation initiale du cadrage documentaire uniquement, le propriétaire a ensuite indiqué : « Commencez le développement ».
- Niveau : C pour toute migration ; le propriétaire fusionne la PR par son clic.
- Opérations autorisées : branche dédiée `feature/task-015-transactions` ; développement des dossiers de location/vente, règles métier, statuts, justificatifs, historique, tests, documentation et préparation d'une PR.
- Décisions consignées : payeur = agence ou propriétaire (modèle A) ; bénéficiaire prévu = IKA SÔ ; barème en attente (« pending »), aucun taux à inventer.
- Restrictions : aucune commission calculée, exigible, journalisée ou payable avant avis juridique professionnel préalable au Mali, conformément à `docs/juridique/note-cadre-juridique-mali.md` ; aucun changement au journal financier ou aux retraits ; retraits toujours désactivés ; aucun paiement réel, déploiement, Neon ou Render ; aucune fusion par l'agent.
- Migration : code SQL éventuel dans une PR seulement ; aucune exécution de migration tant que la sauvegarde chiffrée et la restauration sur base jetable ne sont pas démontrées.
- Condition : aucune PR ouverte constatée avant le démarrage ; branche dédiée créée depuis `main`.
- Expiration : à la fusion ou fermeture de la PR.

### TASK-015 étape 3 — interfaces agence/propriétaire et Owner Center
- Date : 2026-12-01 (UTC).
- Formulation exacte : « J'autorise l'étape 3 de TASK-015 : développe les interfaces agence, propriétaire et Owner Center, conformément aux règles métier et aux garde-fous existants. »
- Niveau : A — interfaces et intégration front uniquement sur les API déjà fusionnées ; aucun schéma, aucune migration, aucune nouvelle règle financière.
- Opérations autorisées : branche dédiée `feature/task-015-interfaces` ; espace participant propriétaire/agence, navigation, confirmations, consultation et dépôt des justificatifs ; écran Owner Center de traitement, filtres, historique ; tests de contrat et de correspondance API ; documentation de suivi ; ouvrir une PR et lire le CI.
- Restrictions : aucune fusion par l'agent ; aucun déploiement ; aucune migration ni opération Neon/Render/production ; aucune commission calculée, exigible, journalisée ou payable ; aucun paiement ni retrait ; aucun élargissement de l'accès agence aux dossiers des agents sans rattachement d'équipe et permission serveur explicites.
- Condition : PR n°96 et PR n°97 fusionnées dans `main` ; branche dédiée créée depuis `main`.
- Expiration : à la fusion ou fermeture de la PR de l'étape 3.


### TASK-016 : migration 113 — abonnements agences et sponsoring
- Date : 2026-12-01.
- Formulation : après demande explicite de confirmation limitée à la migration et au schéma dans la branche TASK-016, le propriétaire a répondu : « Oui vous avez mes autorisation ».
- Niveau : C (migration SQL).
- Opérations autorisées : créer uniquement dans la branche dédiée `feature/task-016-abonnements-sponsoring` la migration additive 113 et son retour arrière ; ajouter les tests PostgreSQL isolés et mettre à jour les fichiers de suivi ; ouvrir/mettre à jour la PR n°101.
- Périmètre : tables de formules et d'abonnements agences, périodes et événements d'audit ; extension de `ika_order_items` pour figer la durée en mois ; extension des campagnes existantes avec emplacement, ciblage et compteur d'impressions ; produits de catalogue initiaux tous inactifs.
- Exclusions explicites : aucune exécution de la migration sur une base réelle ou de production ; aucun accès/modification Neon ou Render ; aucune activation commerciale ou de produit ; aucune fusion dans `main` ; aucun déploiement. Le retour arrière est préparé et testé uniquement sur base temporaire isolée.
- Condition : vérifier les migrations de `main`, les branches et les PR ouvertes avant d'attribuer le numéro. Dernière migration de `main` constatée : 112 ; migration 113 choisie après contrôle de la PR ouverte et des branches référencées.
- Expiration : à la fusion ou à la fermeture de la PR n°101 ; toute exécution en base réelle exige une autorisation distincte.
- État : accord consigné ; PR n°101 reste en brouillon et non fusionnée.


Branche autorisée : `feature/task-019-type-compte`
### TASK-019 — séparation du type de compte et du rôle métier (extension du 03/12/2026)
- Formulation du propriétaire : « Je valide l'organisation recommandée. Intègre-la dans TASK-019, sans régression, avec mise à jour du suivi et tests complets. »
- Niveau : C (migration additive 119 et adaptation des données de profil) ; préparation de la PR, fusion réservée au propriétaire.
- Opérations autorisées : poursuivre exclusivement la branche `feature/task-019-type-compte` / PR #138 ; ajouter `account_kind` (INDIVIDUAL/PROFESSIONAL) et `marketplace_role` (BUYER/TENANT/OWNER/AGENCY/AGENT/BROKER), les validations serveur et l'interface d'inscription ; migration additive 119 et rollback ; tests unitaires/PostgreSQL/contrat, mise à jour des fiches et lecture du CI.
- Décisions confirmées : rôles de sécurité inchangés ; `account_type` existant garde son sens de catégorie commerciale validée ; la déclaration du type/rôle n'accorde aucun droit, aucun statut annonceur ni permission ; les demandes annonceur et validations existantes sont conservées.
- Exclusions : aucune fusion dans `main`, aucun déploiement, aucune exécution de migration réelle, aucun accès ou changement Neon/Render, aucun SMS/paiement réel, aucune activation commerciale, aucune modification des permissions staff.
- Condition : ne pas déclarer la tâche validée avant réussite du CI complet sur le HEAD final et revue du diff ; tout échec préexistant ou test non exécuté doit être signalé.
- Expiration : à la fusion ou à la fermeture de la PR #138.

TASK-020 — décision de politique d'accès ADMIN (audit Phase 0)
- Date : 2026-12-02.
- Formulation exacte du propriétaire : « Pour IKA SÔ, je valide la politique d'accès suivante : Option A — Sécurité stricte. Consignez ce choix dans le suivi et poursuivez l'audit avant toute correction applicative. »
- Décision métier : Option A — Sécurité stricte. Les ADMIN peuvent consulter et traiter uniquement les dossiers relevant des modules et permissions qui leur sont explicitement délégués. Les décisions Premium et les opérations financières sensibles restent réservées au SUPERADMIN. Aucun droit supplémentaire n'est implicite ; les contrôles doivent être appliqués côté serveur et couverts par des tests.
- Niveau : A pour l'audit statique et la consignation documentaire uniquement.
- Opérations autorisées : consigner cette décision dans les fichiers de suivi ; poursuivre l'audit Phase 0 en lecture seule (routes, services, permissions, MFA, emplacements Superadmin, sauvegardes/restauration et couverture de tests) ; actualiser les constats et preuves documentaires.
- Exclusions explicites : aucune correction applicative, aucun SQL/migration, aucune modification de données ou configuration, aucun accès à la production/Neon/Render, aucune activation commerciale, aucune fusion ni aucun déploiement. Toute implémentation fera l'objet d'une demande d'autorisation distincte après clôture du diagnostic.
- État : décision consignée ; audit Phase 0 toujours en cours.

### TASK-022 — corrections P0 sécurité IKA SÔ

- Date : 2026-12-02.
- Formulation exacte du propriétaire : « autorise les corrections P0 d’IKA SÔ sur une branche dédiée, sans fusion ni déploiement. »
- Niveau : autorisation de correction applicative ciblée et de migration additive préparée dans une branche dédiée ; ouverture d'une PR en brouillon et exécution/lecture de CI autorisées.
- Opérations autorisées : sécuriser les gates Owner contre les accès MODERATOR non autorisés ; protéger les services Premium ; séparer revue Badge Étoile et actes réservés au SUPERADMIN ; rendre les droits financiers sensibles non délégables ; exiger un slot PRINCIPAL/SECONDARY valide pour tout privilège SUPERADMIN et protéger le dernier titulaire ; rendre la porte MFA fail-closed lorsque la clé manque et que l'obligation est active ; ajouter les tests et une migration additive avec rollback ; mettre à jour le suivi.
- Exclusions : aucune fusion, aucun déploiement, aucune exécution de migration sur base réelle, aucune modification Neon/Render/production, aucune donnée ou configuration externe modifiée. Les tests PostgreSQL doivent viser exclusivement une base jetable identifiée comme telle.
- Branche : `fix/p0-security-2026-12-02`. PR #134 en brouillon.
- Expiration : à la fin de ce lot P0 ; fusion, déploiement et toute autre famille de corrections nécessitent un accord distinct.
- État : CI #2424 (853 tests), #2448/#2449 (856 tests), puis #2470 push et #2471 pull_request (861 tests chacun, 0 échec, 0 ignoré) réussies. Matrice HTTP ciblée Premium/Badge/hub/notifications ajoutée ; restore-check renforcé et tests simulés ajoutés ; migration 117 + rollback exact testés sur PostgreSQL jetable CI. Restent la matrice exhaustive des 215 routes, la revue des droits historiques, la vérification opérationnelle MFA et un vrai cycle backup/restore sur instance jetable. Aucun merge/deploy autorisé.


### TASK-023 — règle métier P0-05 des comptes Agence
- Date : 2026-12-02.
- Formulation exacte du propriétaire : « Pour IKA SÔ, je choisis l'option C pour la gestion des comptes Agence. Applique cette règle au cahier des charges et au suivi, puis poursuis les corrections autorisées sans fusion ni déploiement. »
- Décision : Option C. Un compte peut déclarer le statut Agence, mais reste « En attente de vérification » jusqu'à acceptation des justificatifs. Les fonctionnalités réservées à la catégorie AGENCY exigent le cumul demande Agence approuvée + justificatif accepté et vérification enregistrée côté serveur.
- Niveau : A pour la consignation documentaire ; cette décision métier précise P0-05 dans le périmètre de correction P0 déjà autorisé.
- Opérations : mettre à jour le cahier des charges, le cahier d'ordonnance, les suivis et tests associés ; poursuivre les corrections P0 sur la branche dédiée ; ouvrir/actualiser la PR en brouillon et lire la CI.
- Exclusions : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Neon, Render ou production ; aucune activation commerciale ; aucun changement juridique ou validation de RCCM au nom d'une autorité.
- État : décision consignée ; la logique de catégorie AGENCY vérifie déjà les deux conditions dans la branche P0 ; test de catégorie actualisé. Recette UI/HTTP exhaustive encore ouverte.


### Arbitrage complémentaire en attente — remplacement du RCCM (2026-12-02)
- La décision Option C déjà approuvée exige une demande Agence approuvée et un justificatif accepté pour les fonctions AGENCY.
- Question distincte non encore tranchée : lorsqu'une agence déjà vérifiée dépose un nouveau RCCM, l'ancienne vérification doit-elle être suspendue immédiatement jusqu'au contrôle du nouveau fichier ?
- Comportement strict actuellement présent dans la branche : le nouveau dépôt efface l'état de vérification antérieur et bloque temporairement les fonctions AGENCY.
- Ce comportement est **provisoire et non approuvé séparément** ; aucune fusion ni aucun déploiement avant réponse du propriétaire.
Branche historique : `audit/phase-0-staff-routes-2026-12-03`


### EXEC-001 — exécution autonome des corrections sur branche dédiée
- Date : 2026-12-03.
- Formulation du propriétaire : directive impériale « mode d'exécution autonome et résolution définitive », applicable à toutes les tâches de création, développement, correction, optimisation et maintenance de IKA SÔ.
- Décision : l'agent est autorisé à analyser et modifier directement le code, les tests, les migrations préparées et la documentation sur des branches dédiées ; il prend les décisions techniques réversibles sans sollicitation répétitive et mène les corrections jusqu'aux vérifications disponibles. La politique métier Option A reste la référence : aucun droit ADMIN implicite, accès limité aux modules et permissions explicitement accordés.
- Autorisations : modifications applicatives ciblées, ajout de tests, migrations additives avec rollback préparées, CI, mises à jour des matrices, cahiers et suivis.
- Exclusions maintenues : aucune fusion dans `main`, aucun déploiement, aucune exécution de migration sur base réelle, aucun accès ou changement Render/Neon/production, aucun accès/affichage de secrets, aucun paiement/SMS réel et aucune restauration sur production. Les tests de migration/backup doivent viser une base jetable identifiée.
- Cette décision remplace l'exclusion de correction applicative inscrite dans TASK-020 uniquement pour les changements réversibles sur branche dédiée. Elle ne lève aucune protection de production ni aucune exigence d'autorisation pour les opérations irréversibles.
- État : ACTIVE.

Branche cible : `main`


### TASK-025 — correction ciblée du verrou de newsletter
- Date : 2026-12-04.
- Formulation du propriétaire : « Continuez » (poursuite de l'audit et des corrections IKA SÔ).
- Niveau : A (code réversible, sans migration ni dépendance).
- Opérations autorisées : branche dédiée, correction de stats.sendNewsletter, tests de régression, documentation, PR en brouillon et lecture CI.
- Exclusions : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret et aucun envoi e-mail réel.
- Branche : fix/task-025-newsletter-reservation-2026-12-04, PR #148.
- État : correction et tests ajoutés ; CI du HEAD final à vérifier.

### TASK-029 : audit messagerie privée, webhooks et notifications ciblées
- Date : 2026-12-05.
- Formulation : « Audit avec les messageries privées, les webhooks et les notifications ciblées, en conservant cette décision comme règle métier. »
- Niveau : A.
- Opérations autorisées : audit des composants existants ; corrections ciblées et réversibles sur branche dédiée ; tests ; documentation ; ouverture de PR ; suivi de CI.
- Exclusions : aucune fusion ; aucune migration ; aucune modification de production, Neon ou Render ; aucun secret ; aucune opération de purge/rétention ; aucun changement de règle d'accès aux pièces d'identité annonceur.
- Décision métier maintenue : MODERATOR n'accède pas aux pièces d'identité des demandes annonceur ; ADMIN/SUPERADMIN doivent avoir le module `agencies` et les permissions de service ; pièces AGENCE avec `trust.agency_badge`.
- Condition : travailler sur branche dédiée issue du main vérifié ; préserver PR #186 et les autres travaux existants.
- Expiration : à la clôture ou à la fermeture de la PR TASK-029.


### TASK-030 : outbox durable et quotas partagés des notifications externes
- Date : 2026-12-05.
- Formulation : « J’autorise TASK-030, y compris la préparation de la migration additive de l’outbox et des quotas partagés, sur une branche dédiée. Aucune application en production ni fusion automatique. »
- Niveau : C (migration additive).
- Opérations autorisées : branche dédiée ; code applicatif ciblé ; migration additive 133 et script de rollback préparés ; tests ; documentation ; ouverture de PR et lecture de CI.
- Exclusions explicites : aucune fusion ; aucune application de migration sur une base réelle ; aucun déploiement ; aucun accès/changement production, Neon ou Render ; aucun secret ; aucun appel réel aux fournisseurs ; aucune purge ni modification de rétention.
- Règles conservées : consentement et préférences utilisateur ; confidentialité du contenu privé ; WhatsApp limité à la décision finale Premium ; restrictions d'accès aux pièces d'identité annonceur ; aucune modification du Badge Étoile.
- Condition : branche dédiée issue du main vérifié ; PR #188 TASK-029 est déjà fusionnée par le propriétaire dans main (commit `0a466c4a537f3f500950694b9c4bcd63505cf977`).
- Expiration : à la clôture ou fermeture de la PR TASK-030. Fusion et application de migration restent interdites sans accord distinct.


### TASK-034 — consolidation IKA SÔ, Phase 0 : audit et architecture cible
- Date : 2026-12-06.
- Formulation du propriétaire : « ambition = complet ; méthode = progressive ; organisation des interfaces = unifiee. Poursuis conformément à ces décisions et à ma directive impériale. »
- Niveau : A pour l'audit statique et la documentation de Phase 0.
- Opérations autorisées : consulter l'Ordonnance consolidée et les règles du dépôt ; lire le dépôt et les PR/CI ; requalifier les constats ; créer la fiche TASK-034 et le rapport d'audit ; mettre à jour les documents de suivi ; créer une branche dédiée et ouvrir une PR documentaire en brouillon.
- Exclusions explicites : aucun code applicatif ; aucune migration ; aucune suppression/altération de données ; aucun appel fournisseur réel ; aucun secret ; aucune modification Render, Neon ou production ; aucune fusion ; aucun déploiement.
- Condition : Phase 0 uniquement. L'Ordonnance consolidée §25 impose la validation du diagnostic et de l'architecture cible avant toute intervention structurelle.
- Expiration : à la fusion ou à la fermeture de la PR documentaire de TASK-034.
- État : Phase 0 exécutée ; en attente de validation du propriétaire avant TASK-035.


### OWNER-GUARDIAN-001 — intégration du skill de protection des objectifs IKA SÔ
- Date : 2026-12-09.
- Formulation du propriétaire : « envoie sur le depot », après validation du périmètre du skill IKA SÔ Owner Guardian v1.0.
- Niveau : C, car l'intégration modifie une règle permanente AI_CONTROL.
- Opérations autorisées : branche dédiée ; intégrer le skill dans `AI_CONTROL/02_RULES/ORDRE_PERMANENT_EXECUTION_ACCELEREE.md` ; actualiser le présent registre, `CURRENT_TASK.md` et `LIVE.md` ; ouvrir une Pull Request.
- Exigences intégrées : écouter les exigences jusqu'au signal explicite de fin ; lire et consolider les documents existants avant toute création ; économiser les tokens ; interface Super Admin intuitive ; identité visuelle IKA SÔ unifiée ; responsive et lisibilité ; correspondance réelle interface/API/permissions ; documentation fonctionnelle précise ; vérification et preuve avant déclaration de conformité.
- Exclusions : aucune fusion ; aucun déploiement ; aucun changement de code applicatif, API, base de données, migration, Render, Neon ou production.
- Branche : `docs/owner-guardian-skill-2026-12-09`.
- État : **INTÉGRATION TERMINÉE** ; PR #203 fusionnée par le propriétaire le 09/12/2026 à 01:31:32 UTC ; commit de fusion `f5bedf17610b2e4ee1bf4c25b2c4cf77e3bdae99`.


### Validation TASK-034 et autorisation TASK-035 — 09/12/2026

**TASK-034 — validation du rapport**
- Date : 09/12/2026.
- Formulation du propriétaire : « Je valide le rapport TASK-034. »
- Décision : rapport Phase 0 validé ; PR #201 était déjà fusionnée dans main le 08/12/2026.
- Effet : clôture de l'attente de validation du rapport ; n'autorise pas rétroactivement de modification applicative.

**TASK-035 — architecture détaillée des interfaces unifiées**
- Date : 09/12/2026.
- Formulations du propriétaire : « Prépare TASK-035 : architecture détaillée des interfaces unifiées, sans commencer les modifications du code avant l'autorisation requise. » puis « Executez toi meme ».
- Niveau : A — conception et documentation.
- Opérations autorisées : lecture statique du dépôt et des suivis ; cartographie des 27 constats ; conception de navigation, interfaces, contrats API, services, permissions et sources de données ; mise à jour des documents de référence ; branche dédiée ; PR documentaire ; lecture de la CI.
- Livrables autorisés : rapport TASK-035, fiche TASK-035, mise à jour de ARCHITECTURE_TECHNIQUE.md, de TASK-034, du backlog, de CURRENT_TASK, de LIVE, de ce registre et correction documentaire des liens d'instruction des activations.
- Exclusions explicites : aucun code applicatif, aucun changement API, aucune migration ou modification SQL, aucune donnée, aucun secret, aucun accès ou changement Render/Neon/production, aucun appel fournisseur réel, aucune fusion et aucun déploiement.
- Condition : le développement de chaque lot ultérieur exige une autorisation distincte du propriétaire ; la présente autorisation ne couvre que la conception et la documentation.
- PR : #219 ouverte en brouillon sur `docs/task-035-interfaces-unifiees-2026-12-09` ; CI GitHub Actions en cours sur la dernière révision ; suivre le dernier contrôle dans la PR #219.
- Expiration : à la fusion ou fermeture de la PR documentaire TASK-035.


### TASK-036 — développement du Lot 1 : paramètres canoniques
- Date : 09/12/2026.
- Formulation exacte du propriétaire : « Je valide TASK-035 et j'autorise le Lot 1 de développement uniquement, dans les limites définies dans sa fiche. »
- Référence : TASK-035 validée ; PR #219 fusionnée dans main à 18:39:14 UTC, commit `3faab63a6498f4059dbb956ade9a6a1b8cce95c9`.
- Niveau : développement applicatif ciblé et réversible, sans migration ni modification de données.
- Opérations autorisées : branche dédiée issue de main ; modifications de code et tests strictement limités à la fiche `AI_CONTROL/03_TASKS/TASK-036_LOT1_PARAMETRES_CANONIQUES.md` ; documentation de suivi ; ouverture d'une PR en brouillon ; lecture de la CI.
- Périmètre : éditeur canonique du logo ; consentement analytique unique dans /profil ; renvois des activations Paiement en ligne et Badge Étoile ; valeurs par défaut communes de l'accueil ; libellés distincts nom de marque / titre SEO.
- Exclusions explicites : lots 2 à 7 de TASK-035 ; toute refonte hors périmètre ; SQL, migrations, schéma, données, secrets, Render, Neon, production, fournisseurs réels, fusion, déploiement et rollback.
- Condition : aucune modification de `main` directement ; aucune fusion de la PR TASK-036 sans nouvel accord explicite ; aucune modification d'environnement ou donnée réelle.
- Branche : `feat/task-036-lot1-parametres-canoniques-2026-12-09`.
- PR : #220 ouverte en brouillon le 09/12/2026 ; https://github.com/bkontao-crypto/Ika-so/pull/220 ; non fusionnée.
- Expiration : à la clôture de la PR TASK-036 ; l'autorisation ne couvre aucun autre lot.

### TASK-037 — Lot 2 TASK-035 : file centrale des demandes
- Date : 2026-12-09, après fusion de la PR #220.
- Formulation du propriétaire : « C'est fait lancer le Lot 2 immédiatement ».
- Contexte vérifié avant exécution : PR #220 (Lot 1) fusionnée par le propriétaire dans `main` à 19:43:47 UTC, commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`.
- Opérations autorisées : créer une branche dédiée ; unifier dans `#/requests` la consultation des demandes annonceur/agence, annonces en attente, mises à la une et demandes Premium ; ajouter filtres, recherche, pagination et tiroirs de détail ; appeler les endpoints de décision métier existants ; retirer les panneaux d'affichage concurrents des vues Annonces, Agences et Paiements ; renforcer l'affichage des pièces AGENCE selon `trust.agency_badge` ; tests associés ; mise à jour des fiches de suivi ; ouvrir une PR en brouillon et lire la CI.
- Branche : `feat/task-037-lot2-file-demandes-2026-12-09`.
- Exclusions explicites : Lots 3 à 7 ; signalements/réclamations et confiance ; endpoint générique de décision ; modification des règles métier ou financières ; SQL, migrations, schéma, données, secrets ; Render, Neon, fournisseurs et production ; fusion, déploiement ou rollback.
- Condition : chaque service métier conserve ses validations, permissions, contrôles de concurrence et journaux ; les listes sont chargées uniquement si le résumé serveur confirme le module ; les pièces privées restent protégées par le serveur.
- Expiration : autorisation d'exécution expirée à la fusion de la PR #221 le 09/12/2026 à 23:12:12 UTC.
- État : LOT 2 FUSIONNÉ PAR LE PROPRIÉTAIRE ; commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47` ; aucune mise en production revendiquée.


### TASK-038 — Lot 3 TASK-035 : signalements/réclamations et séparation Confiance/Alertes
- Date : 09/12/2026.
- Formulation exacte du propriétaire : « Continuez avec Lot 3 ».
- Contexte vérifié : TASK-035, §4.5 et §4.6 ; Lot 2 fusionné par le propriétaire via PR #221 le 09/12/2026 à 23:12:12 UTC, commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`.
- Niveau : A — développement réversible sans migration, dépendance nouvelle, modification de workflow ou action de production.
- Opérations autorisées : créer une branche dédiée issue de `main` ; centraliser dans `#/complaints` les réclamations d'annonces et signalements de personnes, commentaires et avis ; ajouter filtres de catégorie et de statut ; conserver le workflow d'affectation, commentaires internes/visibles, résolution et clôture ; retirer les panneaux concurrents des vues Annonces et Confiance ; conserver dans `#/trust` les justificatifs, badges, blacklist et alertes de confiance ; aligner les gardes de routes sur les modules concernés tout en conservant les permissions métier des services ; ajouter les tests HTTP/UI nécessaires ; mettre à jour les fiches de suivi ; ouvrir une PR et suivre la CI.
- Exclusions explicites : aucune fusion par l'agent ; aucun déploiement, Render, Neon ou production ; aucun SQL, migration, schéma ou donnée ; aucun secret ; aucune dépendance ; aucun changement des règles métier de sanction ou de décision.
- Conditions de sécurité : la file Owner exige le module `complaints` et la permission de service `moderation.review` ; les actions de signalement préservent les MODERATOR via `moderation` et les ADMIN via la délégation `complaints` ; les alertes de confiance restent derrière `requireTrustAccess` et la permission de service ; les lectures privées portent `Cache-Control: no-store` ; chaque action continue d'appeler son service métier et son audit.
- Branche : `feat/task-038-lot3-signalements-reclamations-2026-12-09`.
- Expiration : à la fusion ou à la fermeture de la PR TASK-038 ; toute migration, opération de production ou fusion nécessite une autorisation distincte.
- PR : #222 ouverte en brouillon sur `feat/task-038-lot3-signalements-reclamations-2026-12-09` ; https://github.com/bkontao-crypto/Ika-so/pull/222.
- État : CI push #48431772811 et CI PR #48431898986 réussies sur le HEAD code/test `e7e20286926428979afa6adb522e67240fba5631` (1 068/1 068). Les commits ultérieurs sont uniquement documentaires ; PR #222 reste en brouillon, non fusionnée ; aucune mise en production autorisée.


### TASK-039 — Lot 4 TASK-035 : navigation Commerce & finances et compatibilité des catalogues
- Date : 10/12/2026.
- Formulation exacte du propriétaire : « Continuez avec lot 4 ».
- Référence : TASK-035, §3.1 et §4.7 ; base `main` au commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47`. La PR #222 du Lot 3 reste indépendante, en brouillon et non fusionnée.
- Niveau : A — développement réversible, branche dédiée, tests, PR brouillon et lecture de CI.
- Opérations autorisées : fusionner les groupes de menu Paiements & Premium et Gestion économique en Commerce & finances ; ranger la file des demandes dans Demandes & modération et les écrans Trust/Badge Étoile dans Confiance & vérifications ; préserver les routes et préférences locales ; afficher la correspondance `legacyOfferCode` du catalogue et les compteurs de correspondance ; tests ciblés ; mise à jour des suivis.
- Invariants : aucune modification de `MODULE_OF`, `allowed()`, des gardes serveur, permissions, API, services, règles de prix, paiements, commandes ou journaux métier ; `ika_commercial_products` reste le catalogue central et `ika_offers` reste le référentiel historique ; le champ `legacy_offer_code` demeure préservé.
- Exclusions explicites : aucun SQL, migration, schéma, donnée, secret, dépendance, workflow, Dockerfile, Render, Neon, fournisseur réel, production, fusion, déploiement ou rollback.
- Branche : `feat/task-039-lot4-commerce-finances-2026-12-10` ; PR #223 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/223.
- État au démarrage : deux groupes économiques concurrents ; correspondance historique déjà fournie par le service mais non affichée dans le catalogue.
- Expiration : à la livraison/fermeture de la PR TASK-039 ; fusion ou action de production nécessite une autorisation distincte.


### TASK-040 : Lot 5 — compte et sécurité (TASK-035)
- Date : 2026-12-10.
- Formulation : « Continuez avec le lot 5 ».
- Niveau : A.
- Opérations autorisées : branche dédiée, corrections applicatives réversibles dans le périmètre du Lot 5, tests, suivi CI, documentation et PR.
- Périmètre : profil canonique, prévention du doublon de consentement analytique, maintien des préférences de notifications et MFA personnelle, redirection de l'ancienne URL de profil, correction des liens d'aide vers la page Guides existante.
- Exclusions : aucune suppression de fichier, migration, SQL, schéma, donnée, secret, dépendance, workflow, Dockerfile, Render, Neon, fournisseur réel, production, fusion, déploiement ou rollback.
- Branche : `feat/task-040-lot5-compte-securite-2026-12-10`.
- Base : `main` au commit `fc8928c070635fd213c702db865fdaadfccadbf7` (PR #223 fusionnée).
- Expiration : à la livraison/fermeture de la PR TASK-040 ; fusion et production nécessitent une autorisation distincte.


### TASK-041 — Lot 6 TASK-035 : journaux et données partagées
- Date : 10/12/2026.
- Formulation exacte du propriétaire : « Continuez le lot 6 ».
- Référence : TASK-035, §4.1 (Pilotage et journaux), §5.1 (lectures répétées), §6 (autorisations), §7 (contrats UI/API), §9 (Lot 6) et §10 (tests d'acceptation). Le Lot 5 TASK-040 a été fusionné par le propriétaire via PR #224 le 10/12/2026 à 08:29:49 UTC.
- Niveau : A — développement réversible, sans migration, dépendance nouvelle ni changement de données.
- Opérations autorisées : branche dédiée ; unifier l'entrée de navigation Activité/Audit tout en conservant les alias ; préserver le journal des connexions distinct de l'audit ; mutualiser les lectures concurrentes de métadonnées de disponibilité ; borner le cache du catalogue de sources ; ajouter les en-têtes privés/no-store aux lectures de journaux ; tests ciblés ; mise à jour du suivi ; ouvrir une PR brouillon et lire la CI.
- Invariants : permissions et services métier serveur conservés ; aucun cache partagé des événements, traces de comptes, données personnelles ou pièces privées ; les lectures sensibles restent soumises à autorisation à chaque requête ; journal de connexions distinct du journal d'audit.
- Exclusions explicites : aucun SQL, migration, schéma, donnée, secret, dépendance, workflow, Dockerfile, Render, Neon, fournisseur réel, production, fusion, déploiement ou rollback.
- Branche : `feat/task-041-lot6-journaux-donnees-partagees-2026-12-10`.
- Expiration : à la livraison ou fermeture de la PR TASK-041 ; fusion et opérations de production nécessitent une autorisation distincte.
- État initial : changements de code et tests préparés ; CI à contrôler ; recette visuelle non exécutée.


### TASK-042 — Lot 7 : recette responsive, accessibilité et non-régression
- Date : 2026-12-10.
- Formulation exacte : « Continuez le lot 7 ».
- Niveau : A.
- Opérations autorisées : branche dédiée ; audit responsive/accessibilité ; correctifs réversibles frontend ; tests automatisés ; mise à jour des suivis ; PR brouillon ; contrôle CI.
- Référence : TASK-035 §8–§10 ; lots 1 à 6 comme dépendances.
- Exclusions : aucune fusion ; aucun déploiement ; aucune modification Render/Neon/production ; aucun SQL/migration/donnée/secret/dépendance/workflow ; aucune modification des règles métier ou permissions.
- Branche : feat/task-042-lot7-responsive-accessibility-regression-2026-12-10.
- Expiration : à la fusion ou à la fermeture de la PR TASK-042.


### TASK-043 — Poursuite du Lot 7 après fusion de TASK-042
- Date : 2026-12-10.
- Formulation exacte du propriétaire : « Continuez lot 7 fusionnée ».
- Contexte : PR #226 / TASK-042 fusionnée par le propriétaire à 10:32:21 UTC ; commit de fusion 3d52acc29b7cec0019aadfc87f4b5242a6697f68 ; CI post-fusion #48526048539 réussie (1 087/1 087).
- Niveau : A — branche dédiée, tests statiques de non-régression responsive et documentation.
- Opérations autorisées : ajouter des tests automatisés statiques sur les règles responsive publiques ; actualiser fiches, rapports, backlog et relais ; ouvrir une PR et contrôler la CI.
- Exclusions : aucun changement de code applicatif/CSS, aucune donnée, aucun SQL/migration, secret, dépendance, workflow, permission métier, endpoint, Render, Neon, production, déploiement ou rollback. Les corrections des enregistrements d'annonces nécessitent une tâche et une autorisation séparées.
- Branche : feat/task-043-lot7-postmerge-responsive-tests-2026-12-10.
- Expiration : à la fusion ou fermeture de la PR TASK-043.


### TASK-044 — Corrections responsive ciblées et recette d'accessibilité réelle
- Date : 10/12/2026.
- Formulation exacte du propriétaire : « J'autorise TASK-044 : poursuivez les corrections responsive ciblées, les tests réels, les vérifications d'accessibilité et les documents de suivi, conformément aux garde-fous du dépôt. »
- Référence : TASK-035 §8–§10, TASK-042 et TASK-043 ; main au commit e5b2cd44388400de32ca7bb9bad067dd44cccc59 ; aucune PR ouverte au démarrage.
- Niveau : A — correctifs frontend réversibles, tests, documentation, branche dédiée et PR brouillon.
- Opérations autorisées : corriger le tiroir mobile public (ARIA, focus, inertie du fond, Échap, retour de focus), ajuster les zones tactiles et safe-area, ajouter des tests ciblés, tenter une recette navigateur publique en lecture seule, actualiser les documents de suivi, ouvrir une PR et suivre la CI.
- Fichiers applicatifs autorisés : public/js/components/chrome.js et public/css/refonte.css ; mise à jour strictement générée de la seule empreinte VERSION dans public/sw.js via stamp-sw ; tests dans test/task-044-responsive-accessibility.test.js.
- Exclusions : aucune fusion, aucun déploiement, aucun accès/changement Render, Neon ou production ; aucun SQL, migration, donnée, secret, dépendance, workflow, Dockerfile, permission métier, endpoint, paiement, publication ou changement commercial.
- Condition : ne pas déclarer les viewports 360/390/768 px testés sans changement réel et preuve de dimensions ; la tentative TinyFish a échoué à ouvrir DevTools/redimensionner la fenêtre, donc une recette appareil reste à confirmer.
- Branche : feat/task-044-responsive-accessibility-real-tests-2026-12-10.
- Expiration : à la fusion ou fermeture de la PR TASK-044 ; toute fusion ou opération de production exige une autorisation distincte.


### TASK-046 — Découplage du hook Git, empreinte Service Worker et CI indépendante
- Date : 2026-12-11.
- Formulation du propriétaire : « Oui », en réponse à la recommandation de lancer le correctif global de la chaîne de livraison sur une branche dédiée, séparée de la PR #248.
- Niveau : C, car le périmètre modifie `package.json`, `.github/workflows/ci.yml` et `Dockerfile`. Le propriétaire conserve la fusion par son clic.
- Opérations autorisées : créer une branche dédiée ; retirer l'installation automatique du hook du cycle `prepare` ; conserver l'installation manuelle ; corriger le calcul d'empreinte pour travailler sur l'index Git et préserver les changements non indexés ; renforcer les tests du hook ; séparer les jobs CI d'intégrité Service Worker, tests PostgreSQL et build Docker ; simplifier le Dockerfile et .dockerignore ; actualiser README et AI_CONTROL ; ouvrir une PR brouillon et suivre les contrôles.
- Exclusions : aucune fusion par l'agent ; aucun déploiement, accès ou changement Render/Neon/production ; aucune migration, donnée, secret, suppression de fichier, nouvelle dépendance ou modification de version de dépendance.
- Branche : `fix/sw-stamp-hook-ci-decoupling-2026-12-11`, créée depuis `main` au commit `84cdd817bd16f55e3b217ce288576f126dcba865`.
- PR #248 / TASK-045 reste séparée et inchangée.
- PR #249 ouverte en brouillon ; runs push #48819208128 et pull_request #48819222057 réussis sur le HEAD documentaire `68f38f0694834a698d1e508e725b41c0b5f3ae0d` : 1 134/1 134 tests, empreinte et build Docker réussis.
- Expiration : à la fusion ou fermeture de la PR TASK-046.


### TASK-045 — Présentation professionnelle de l'accès Owner et du résumé de compte
- Date : 11/12/2026.
- Formulation du propriétaire : « Oui vous avez toutes les autorisations, réglez le problème », dans le cadre de la correction de TASK-045 et de sa CI.
- Niveau : A — frontend réversible, tests ciblés, suivi documentaire, branche dédiée et PR brouillon.
- Opérations autorisées : présenter Owner Control Center comme bouton principal ; séparer visuellement État, Équipe et Compte ; mettre l'état Actif en vert ; corriger les tests statiques et réconcilier les documents de suivi.
- Exclusions : aucune modification API, permissions, rôles, règles métier, abonnement, SQL, migration, donnée, secret, Render, Neon, production, fusion ou déploiement.
- Ancienne PR #248 supersédée à cause de sa divergence avec main et des conflits documentaires ; nouvelle branche créée depuis le main à jour.
- État : CI de la branche réconciliée à contrôler ; aucune validation finale revendiquée.


### TASK-047 — correction de l'Observatoire sur mobile
- Date : 2026-12-12.
- Formulation : demande explicite du propriétaire en deux points : garder l'icône maison visible à l'extrémité droite de l'en-tête sur petits écrans ; rendre interprétables les diagrammes de l'Observatoire en ajoutant leurs axes.
- Niveau : A.
- Opérations autorisées : branche dédiée, corrections frontend limitées à l'en-tête mobile et aux graphiques de l'Observatoire, tests ciblés, mise à jour des fichiers de suivi et ouverture d'une PR en brouillon.
- Exclusions explicites : aucune fusion par l'agent ; aucun déploiement ; aucune modification Render, Neon, production, données, migration, API, permissions ou règle métier.
- Condition : vérifier les branches/PR et le code exact avant toute modification ; préserver les axes des graphiques principaux déjà livrés par PR #252 et ne corriger que les mini-courbes KPI encore sans repères.
- Expiration : à la fusion ou à la fermeture de la PR TASK-047.


### TASK-048 — position de la petite maison décorative dans les bandeaux Owner
- Date : 2026-12-12.
- Formulation confirmée par le propriétaire : l'icône concernée est la petite maison verte intégrée au bandeau coloré de chaque interface, et non le bouton Maison/Retour au site de la barre supérieure.
- Niveau : A — correction frontend réversible, tests ciblés, suivi documentaire et PR brouillon.
- Opérations autorisées : branche dédiée ; ajuster uniquement le positionnement responsive de `.welcome > .hero-art` ; ajouter un test ; actualiser CURRENT_TASK, LIVE, backlog et ce registre ; ouvrir une PR brouillon.
- Exclusions : ne pas modifier le bouton global `.site-back`, les routes, les vues, les API, les permissions, les données, les règles métier, le Service Worker, Render, Neon ou la production. Aucune fusion ni aucun déploiement par l'agent.
- Cause à traiter : les règles existantes de positionnement de `.hero-art` sont dispersées entre `owner-modern.css` et `owner-hero.css` ; la feuille responsive finale doit imposer explicitement l'ancrage en haut à droite du bandeau sur mobile.
- Expiration : à la fusion ou à la fermeture de la PR TASK-048.


### TASK-049 — réconciliation du plan directeur et des suivis existants
- Date : 12/12/2026.
- Formulation du propriétaire : « Je valide le plan directeur IKA SÔ avec ces décisions : programme = complete_progressif ; environnement = preproduction ; livraison = github. Commencez par examiner le dépôt et tous les documents de suivi existants, consolidez les priorités sans doublons, puis exécutez les travaux autorisés avec tests et rapports de livraison. Aucune opération destructive ou production sans autorisation explicite. »
- Niveau : A pour l'audit documentaire, la réconciliation des statuts, la priorisation, les mises à jour de suivi et la PR documentaire. Aucune fusion par l'agent.
- Opérations autorisées dans TASK-049 : créer une branche documentaire dédiée ; lire les documents existants ; mettre à jour les sources canoniques de suivi ; créer la fiche et le rapport de TASK-049 ; ouvrir une PR brouillon ; vérifier la CI.
- Exclusions : aucun code applicatif, API, permission, SQL, migration, donnée, secret, fournisseur, Render, Neon, production, fusion, déploiement, suppression de fichier ou d'historique. Les autres tâches gardent leur niveau et leur autorisation propres.
- Branche : `docs/task-049-plan-directeur-reconciliation-2026-12-12`, créée depuis `main` au commit `8544db02feecdad188d2370f2195457c8c4f8fb9`.
- Expiration : à la fusion ou fermeture de la PR TASK-049.


### TASK-050 — autorisation de migration additive 135 et tests PostgreSQL isolés
- Date : 2026-12-13.
- Formulation exacte du propriétaire : « Je vous Autorise explicitement TASK-050 à créer cette migration additive et à effectuer ses tests sur une base PostgreSQL isolée, exclusivement sur la branche de test, sans toucher à la production ».
- Niveau : C (migration SQL).
- Opérations autorisées : créer `migrations/135_campaign_moderation_workflow.sql`, son retour arrière protégé `scripts/rollback/135_campaign_moderation_workflow_down.sql`, et les tests d'intégration PostgreSQL dédiés ; exécuter ces tests uniquement sur une base jetable créée à partir de `DATABASE_URL_TEST` dont le nom comporte `test` ; ouvrir une PR vers `Nouvelle/Conception_de_sponsoring` ; consulter les contrôles CI.
- Exclusions : aucun déploiement ; aucune connexion, migration, lecture ou écriture sur Neon/Render/production ; aucune modification de données ou de configuration de production ; aucune activation commerciale ; aucun paiement réel ; aucune fusion de PR par l'agent ; aucun travail sur `main`.
- Garde-fous : migration strictement additive ; retour arrière refusant toute suppression si un dossier ou événement de modération existe ; les produits et campagnes restent dans leurs états actuels.
- État : autorisation accordée ; valable uniquement pour TASK-050 et le périmètre ci-dessus.

### TASK-050 — autorisation du sous-lot applicatif service/API
- Date : 13/12/2026.
- Formulation exacte du propriétaire, en réponse à la proposition de poursuivre l'intégration des services et routes sans nouvelle migration SQL : « ok c'est fait continuons ».
- Niveau : A — modifications applicatives réversibles, tests, documentation et PR brouillon.
- Opérations autorisées : créer une branche dédiée depuis `Nouvelle/Conception_de_sponsoring` ; intégrer le service de soumission/modération des campagnes SPONSORED ; exposer les routes annonceur et personnel ; assurer les corrections/révisions, recours et séparation des modérateurs ; planifier l'escalade des recours au-delà de 48 h ; bloquer commande/paiement avant approbation et activation avant paiement confirmé ; ajouter les tests unitaires et PostgreSQL isolés ; mettre à jour le suivi et ouvrir une PR brouillon vers la branche de test.
- Exclusions : aucune nouvelle migration SQL ; aucune modification des tarifs, produits ou prestataires de paiement ; aucune interface annonceur ou Super Admin dans ce sous-lot ; aucune activation commerciale ; aucun paiement réel ; aucune opération Neon/Render/production ; aucune fusion par l'agent ; aucun travail sur `main`.
- État : autorisation accordée ; exécution en cours sur `task/task-050-publicite-workflow-api-2026-12-13`.


### TASK-050 — interfaces annonceur et Super Admin

- Date : 13/12/2026.
- Formulation exacte du propriétaire : « Oui vous etes autorsé ».
- Niveau : A.
- Périmètre autorisé : créer une interface annonceur pour soumettre et suivre les campagnes, voir l'historique, corriger/resoumettre et exercer un recours ; créer la file de modération Super Admin/personnel dans le Owner Control Center ; ajouter les liens de navigation et le mapping de l'écran vers la permission `moderation` ; ajouter les tests et mettre à jour le suivi.
- Sans nouvelle migration SQL ni nouveau tarif, produit, prestataire de paiement ou fonctionnalité commerciale. Aucun paiement réel, aucune activation/diffusion, aucune opération Neon/Render/production, aucun déploiement.
- Fusion : non autorisée ; PR vers `Nouvelle/Conception_de_sponsoring` uniquement. La PR #266 vers `main` reste hors intervention.


### TASK-050 — simplification du formulaire annonceur et téléversement direct d'image
- Date : 13/12/2026.
- Formulation exacte du propriétaire : « Je veux que l'image soit telechargeable et non un lien, la formulaire est trop compliqué », puis « continuez ».
- Niveau : A — amélioration applicative réversible, sans migration.
- Périmètre : remplacer la saisie manuelle d'un chemin média par un sélecteur de fichier image sur appareil ; contrôler côté navigateur et serveur les formats JPEG/PNG/WebP et la limite existante de 2 Mo ; enregistrer le fichier dans le stockage PostgreSQL existant au sein de la transaction de soumission/révision ; permettre à l'annonceur et à la modération de prévisualiser le visuel selon leurs droits ; simplifier le formulaire et placer les paramètres secondaires dans une section avancée repliée ; ajouter tests et mettre à jour le suivi.
- Exclusions : aucune migration SQL, aucun nouveau fournisseur de stockage, aucun tarif/budget/paiement, aucune activation/diffusion commerciale, aucune opération Render/Neon/production, aucun déploiement, aucune fusion vers main ni fusion de PR par l'agent. PR cible exclusivement Nouvelle/Conception_de_sponsoring ; PR #266 vers main hors intervention.
- Base : commit 250e4b79525de3551a716bbea92acd582382a089 de la branche de test ; branche de travail dédiée fix/task-050-upload-image-formulaire-simple-2026-12-13.
- État : autorisation niveau A accordée pour ce seul correctif.


### TASK-050 — correctif du lien de validation des campagnes publicitaires
- Date : 13/12/2026.
- Formulation exacte du propriétaire : « corrigez ».
- Niveau : A — correction applicative réversible, tests, documentation et PR ; fusion réservée au propriétaire.
- Opérations autorisées : créer une branche dédiée depuis Nouvelle/Conception_de_sponsoring ; corriger les liens des notifications de soumission, recours et escalade vers Owner Control Center > Campagnes publicitaires ; faire traiter les anciennes notifications par la destination canonique ; ajouter les tests ; mettre à jour CURRENT_TASK et LIVE ; ouvrir une PR vers la branche de test et vérifier la CI.
- Exclusions : aucune fusion par l'agent, aucun déploiement, aucune opération Render/Neon/production, aucune migration, aucune modification tarifaire ou paiement réel.
- Branche : fix/campaign-moderation-notification-route-2026-12-13 ; base : Nouvelle/Conception_de_sponsoring au commit 5d1992c5331484a70273d85fb1126706ef68c5a7.
- État : autorisation niveau A accordée ; PR #270 ouverte vers la branche de test ; CI du dernier commit en attente.


### TASK-051 — raccordement des campagnes aux interfaces et accès professionnels
- Date : 13/12/2026.
- Formulation exacte du propriétaire : « raccorder les campagnes aux interfaces manquantes, de compléter les accès annonceurs et professionnels, puis d’effectuer les essais réels sur ordinateur et téléphone. »
- Niveau : A — code applicatif réversible, tests ciblés, documentation et PR ; fusion réservée au propriétaire.
- Opérations autorisées : créer une branche dédiée depuis Nouvelle/Conception_de_sponsoring ; raccorder les campagnes aux interfaces publiques manquantes en réutilisant les placements et API existants ; ajouter l'accès depuis l'espace agence au même espace de campagnes que le profil personnel ; ajouter les tests ciblés et mettre à jour les suivis.
- Exclusions : aucune migration SQL ni nouveau placement en base ; aucun tarif, produit, budget, paiement, remboursement ou changement de règle métier ; aucune activation commerciale ; aucune opération Render/Neon/production ; aucun déploiement ; aucune fusion par l'agent ; aucun travail sur main.
- Recette : CI et tests automatisés à vérifier sur le HEAD final. Les essais réels desktop/mobile sont demandés, mais ne seront déclarés exécutés qu'après accès effectif à la préproduction et aux comptes de test.
- Branche de travail : feat/task-051-campaign-placement-access-responsive-2026-12-13 ; base : 042bf775dd995ca8c43ac714a9b38aa544c721f8.
- État : autorisation A accordée pour ce seul périmètre.


### TASK-025 — parcours PostgreSQL des validations et retraits (poursuite)

- Date : 15/12/2026.
- Formulation du propriétaire : « continuez » (poursuite explicite de TASK-025).
- Niveau : A — tests réversibles et documentation sur branche dédiée ; fusion réservée au propriétaire.
- Périmètre autorisé : compléter les tests PostgreSQL isolés du cycle de retrait, couvrant vérification du moyen, première validation, seconde validation par un autre SUPERADMIN, exécution manuelle simulée, écritures au journal, régularisation après échec et absence de doublons ; mettre à jour les suivis ; ouvrir une PR vers la branche de test et vérifier la CI.
- Exclusions : aucun code de production, migration, changement de permission ou règle métier ; aucun paiement/transfert réel, aucun fournisseur réel, aucun accès/changement Neon/Render/production, aucun déploiement, aucune fusion par l'agent, aucun changement de main.
- Base : branche de test au commit 2e8b1d0e16b7264f83624b080871d6c4d451f05f.
- Branche de travail : audit/task-025-payout-approval-execution-pg-2026-12-15.
- État : PR #285 ouverte en brouillon ; CI push #49453296834 et pull_request #49453301947 vertes sur les trois jobs ; 1 204 tests réussis, 0 échec. Fusion réservée au propriétaire.



### TASK-025 — matrice HTTP du lien de réinitialisation staff

- Date : 15/12/2026.
- Formulation du propriétaire : « continuons avec les tests ».
- Niveau : A — ajout de tests HTTP réversibles et mise à jour de la documentation sur branche dédiée ; fusion réservée au propriétaire.
- Périmètre : tester `POST /staff/accounts/:id/reset-link`, la délégation `users`, les rôles et rangs autorisés, le refus des cibles de rang égal/supérieur et l'en-tête `Cache-Control: no-store) ; vérifier la CI ; ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`.
- Exclusions : aucun code de production, migration, permission ou règle métier modifiés ; aucun lien réel généré, e-mail/SMS envoyé, aucune opération Neon/Render/production, aucun déploiement, aucune fusion par l'agent, aucun changement de `main`.
- Base : HEAD de la branche de test `55cd97dfaa84418ee5309c1cc45a9222d42290a2`.
- Branche : `audit/task-025-staff-reset-link-http-2026-12-15`.
- État : PR #286 ouverte en brouillon ; CI en attente de vérification.

### TASK-025 — atomicité PostgreSQL des sanctions de comptes

- Date : 15/12/2026.
- Formulation du propriétaire : « continuez », après proposition d'un test PostgreSQL réel des sanctions.
- Niveau : A — ajout de tests réversibles et documentation sur branche dédiée ; fusion réservée au propriétaire.
- Périmètre : vérifier sur une base PostgreSQL jetable la transaction de bannissement (compte, annonces, sessions et deux audits), le rollback intégral si l'audit de modération échoue, puis la restauration de visibilité à la levée.
- Exclusions : aucun code applicatif, migration, permission ou règle métier modifiés ; aucune base de production, Neon ou Render ; aucun déploiement, paiement, SMS ou fournisseur réel ; aucune fusion par l'agent ; aucun changement de `main`.
- Base : branche d'intégration `Nouvelle/Conception_de_sponsoring`, HEAD `d25aac315140ec18ab9b955034c279245ebb324d`.
- Branche de travail : `test/task-025-sanctions-postgres-atomicity-2026-12-15`.
- État : test ajouté dans `test/staff-account-status-pg.test.js` ; CI push #49490979758 en cours. La CI doit confirmer l'exécution PostgreSQL avant ouverture de la PR.

### TASK-025 — couverture HTTP de la facturation des notifications

- Date : 16/12/2026.
- Formulation du propriétaire : « reprendre l'audit pour identifier précisément la prochaine opération sensible non couverte, puis poursuivre dans le respect des règles du dépôt. »
- Niveau : A — tests HTTP réversibles et documentation ; fusion réservée au propriétaire.
- Périmètre : couvrir les routes staff de consultation de la facturation des notifications, rapprochement des réservations, modification des tarifs et crédit manuel ; vérifier les refus USER, MODERATOR, ADMIN sans délégation et ADMIN délégué, ainsi que l'accès SUPERADMIN ; mettre à jour LIVE/CURRENT_TASK et ouvrir une PR vers la branche d'intégration.
- Exclusions : aucun code applicatif, permission, migration, donnée persistante, configuration ou opération réelle de facturation/crédit ; aucune opération Neon/Render/production, aucun déploiement, aucune fusion par l'agent, aucun changement de main.
- Branche de travail : `test/task-025-notification-billing-http-2026-12-16`, basée sur le commit d'intégration `6b3e66377ffdbc6f9ec414fbec4ce2974d5c0336`.
- État : PR #318 fusionnée au commit `47c9ab80d8bc1fba03a38a240a0e7d86aa4ea416` ; CI run `49704148317` réussie sur tests/PostgreSQL, Docker et Service Worker.

### TASK-025 — matrice HTTP du Monetization Manager

- Date : 16/12/2026.
- Formulation du propriétaire : « CONTINUEZ » (poursuite explicite de TASK-025).
- Niveau : A — tests HTTP réversibles et documentation ; fusion réservée au propriétaire.
- Périmètre : couvrir par tests HTTP la lecture de configuration, l'interrupteur global, les interrupteurs de module, catégorie et pays, ainsi que la simulation ; vérifier les refus USER, MODERATOR, ADMIN sans droit, ADMIN avec tentative d'octroi individuel non délégable et ADMIN délégué `payments`, puis l'accès SUPERADMIN ; vérifier qu'aucun service n'est appelé après refus ; mettre à jour LIVE/CURRENT_TASK et ouvrir une PR vers la branche d'intégration.
- Exclusions : aucun code applicatif, permission, migration, donnée persistante, configuration, activation réelle de monétisation ou de produit, achat/paiement, opération Neon/Render/production, déploiement, fusion par l'agent ou changement de `main`.
- Base : branche d'intégration `Nouvelle/Conception_de_sponsoring`, commit `47c9ab80d8bc1fba03a38a240a0e7d86aa4ea416`.
- Branche de travail : `test/task-025-monetization-manager-http-2026-12-16`.
- État : PR #319 ouverte vers `Nouvelle/Conception_de_sponsoring` ; run push `49705291476` en cours sur le HEAD `8d99bad82525ca1c42b8ce2262a4c1d47966b87c`.

### TASK-025 — matrice HTTP des mutations de la liste noire

- Date : 16/12/2026.
- Formulation du propriétaire : « CONTINUEZ » (poursuite explicite de TASK-025).
- Niveau : A — tests HTTP réversibles et documentation sur branche dédiée ; fusion réservée au propriétaire.
- Périmètre : compléter la couverture HTTP de `POST /staff/blacklist` et `POST /staff/blacklist/:id/remove`, vérifier le double contrôle délégation Owner `trust` + permission métier `trust.blacklist`, les refus USER/MODERATOR/ADMIN sans délégation/ADMIN délégué sans permission, et l'accès ADMIN autorisé/SUPERADMIN ; mettre à jour la fiche d'audit et les suivis ; ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`.
- Exclusions : aucun code métier, permission, migration, donnée persistante, entrée de liste noire, bannissement ou suppression de session réelle ; aucune opération Neon/Render/production, aucun déploiement, aucune fusion par l'agent, aucun changement de `main`.
- Branche : `test/task-025-blacklist-http-matrix-2026-12-16`, créée depuis le HEAD d'intégration vérifié après PR #320 (`6970772b01f0b26fa1f0cb91e309f36f76fd79a8`).
- État : tests et documentation en cours ; CI à vérifier avant validation.


### TASK-025 — matrice HTTP du Centre des activations

- Date : 16/12/2026.
- Formulation du propriétaire : « c'est fait », confirmant la fusion de la PR #321 et la poursuite de TASK-025 déjà autorisée sous EXEC-001.
- Niveau : A — tests HTTP réversibles et documentation sur branche dédiée ; fusion réservée au propriétaire.
- Périmètre : compléter la matrice HTTP des cinq routes `GET /staff/owner/activations`, `PUT /staff/owner/activations/:key`, `POST /staff/owner/activations/:key/verify`, `GET /staff/owner/activations/:key/guide` et `POST /staff/owner/activations/:key/activate` ; vérifier refus anonyme/USER/MODERATOR/ADMIN et accès SUPERADMIN ; vérifier qu'aucune opération privilégiée n'est exécutée après refus ; mettre à jour la fiche TASK-025 et les suivis ; ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`.
- Exclusions : aucun code métier, permission, configuration, migration, réglage d'activation ou donnée persistante modifiés ; aucune vérification réelle, aucun interrupteur actionné, aucune activation commerciale/financière, aucune opération Neon/Render/production, aucun déploiement, aucune fusion par l'agent, aucun changement de `main`.
- Base : commit d'intégration confirmé après fusion PR #321 : `2c53873663da034cbbca8f92deeed10020ce7a2a`.
- Branche de travail : `test/task-025-activations-http-matrix-2026-12-16`.
- État : matrice HTTP ajoutée dans `test/p0-security-http.test.js` ; CI à exécuter et contrôler sur le HEAD final.


### TASK-025 — matrice HTTP de la modération Découvrir

- Date : 16/12/2026.
- Formulation du propriétaire : « contrinuez » / « continuez » (poursuite de TASK-025).
- Niveau : A — tests HTTP réversibles et documentation sur branche dédiée ; fusion réservée au propriétaire.
- Périmètre autorisé : couvrir `GET /staff/discover/reports`, `POST /staff/discover/:id/hide`, `POST /staff/discover/:id/dismiss` et `POST /staff/discover/:id/restore` ; vérifier refus anonyme/USER/ADMIN sans délégation/ADMIN délégué au mauvais module, accès MODERATOR/ADMIN délégué `moderation`/SUPERADMIN, et absence d'appel service après refus ; mettre à jour la fiche TASK-025 et les suivis ; ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`.
- Exclusions : aucun code métier, permission, migration, donnée persistante, publication, signalement, masquage/rétablissement ou audit réel modifié ; aucune opération Neon/Render/production, aucun déploiement, aucune fusion par l'agent, aucun changement de `main`.
- Base : commit d'intégration après fusion PR #322 : `60d5db7614611f13059b495f8b46fe514611f096`.
- Branche de travail : `test/task-025-discover-moderation-http-2026-12-16`.
- État : test HTTP ajouté dans `test/p0-security-http.test.js` ; CI à contrôler sur le HEAD final avant ouverture de PR.


### TASK-025 — matrice HTTP de lecture de la géolocalisation staff

- Date : 16/12/2026.
- Formulation du propriétaire : « continuez » (poursuite de TASK-025).
- Niveau : A — tests HTTP réversibles et documentation sur branche dédiée ; fusion réservée au propriétaire.
- Périmètre autorisé : couvrir `GET /staff/listings/:id/geo` ; vérifier refus anonyme et USER, accès MODERATOR/ADMIN/SUPERADMIN, absence d'appel service après refus et absence de route POST staff ; mettre à jour la fiche TASK-025 et les suivis ; ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`.
- Exclusions : aucune lecture/modification de localisation réelle, aucun code métier, SQL, permission, migration, donnée persistante, opération Neon/Render/production, déploiement ou fusion par l'agent ; aucun travail sur `main`.
- Base : commit d'intégration après fusion PR #323 : `366136e95d97739c5df99e4982e0d73605a4c301`.
- Branche de travail : `test/task-025-staff-listing-geo-http-2026-12-16`.
- État : test HTTP ajouté dans `test/p0-security-http.test.js` ; CI à contrôler sur le HEAD final avant ouverture de PR.


### CORR-HEADER-001 — correction du double rendu de l’en-tête
- Date : 17/12/2026.
- Formulation exacte du propriétaire : « corrige ce problème maintenant traiter cela dans une branche GitHub dédiée, sans toucher à `main` ».
- Niveau : A — correction frontend réversible, test de non-régression, branche dédiée, PR et contrôle CI ; fusion réservée au propriétaire.
- Périmètre : corriger les reconstructions successives de l’en-tête au chargement/actualisation ; coordonner le premier rendu avec le chargement de la configuration et de la session ; conserver les actualisations légitimes après le démarrage ; ajouter un test ciblé.
- Fichiers autorisés : `public/js/app.js`, `public/js/components/chrome.js`, `test/header-responsive.test.js`, suivis CURRENT_TASK/LIVE et présent registre.
- Branche de travail : `fix/header-double-render-2026-12-17`, créée depuis le HEAD d’intégration `590545d7843514209ff81cb543eb05cac0efe210`.
- Exclusions : aucune modification de `main`, aucune fusion par l’agent, aucun déploiement, aucune action Render/Neon/production, aucune donnée, migration, dépendance, workflow, permission ou API métier modifiés.
- État : correction et test ajoutés ; tests locaux non exécutés ; CI à contrôler sur le HEAD final ; recette visuelle navigateur en attente.
- Expiration : à la fusion ou à la fermeture de la PR dédiée.


### CORR-PARTNER-LOGO-001 — affichage des logos des partenaires
- Date : 17/12/2026.
- Formulation du propriétaire : « je vous autorise », en réponse à la proposition de corriger les autorisations de lecture des logos partenaires.
- Niveau : A — correction applicative réversible, tests, branche dédiée, PR et suivi CI ; fusion réservée au propriétaire.
- Périmètre : inclure les logos de `ika_partners` dans `readPublicImage()` ; rendre public le logo uniquement si le partenaire est `ACTIVE` ; conserver l'accès du personnel aux logos masqués pour prévisualisation/modération ; ajouter les tests de visibilité publique, d'accès personnel et d'identifiant invalide.
- Fichiers autorisés : `server/lib/file-storage.js`, nouveau test `test/partner-logo-media.test.js`, suivis CURRENT_TASK/LIVE et présent registre.
- Branche : `fix/partner-logo-public-media-access-2026-12-17`, créée depuis le HEAD d'intégration `daaab5ec29a5b1d8ff305a1422be6b894cd35cea`.
- Exclusions : aucune migration, modification de schéma, donnée, permission métier, dépendance, Render/Neon/production, déploiement ou modification de `main). Aucune fusion par l'agent.
- État : correction et tests ajoutés ; tests locaux non exécutés ; CI à vérifier sur le HEAD final ; recette visuelle après déploiement manuel.
- Expiration : fusion ou fermeture de la PR dédiée.

### TASK-052 — paiement publicitaire après approbation et activation automatique
- Date : 17/12/2026.
- Formulation exacte du propriétaire : « implémenter ce parcours complet dans une nouvelle branche GitHub dédiée, en conservant le système de paiement existant et sans toucher à `main` ».
- Niveau : A — intégration réversible sans migration, sans nouvelle dépendance ; fusion réservée au propriétaire.
- Périmètre : réutiliser la soumission/modération TASK-050 ; autoriser la création d'une commande sponsoring uniquement après approbation (ou recours accepté) ; présenter les durées et tarifs du catalogue serveur ; créer la commande via le moteur commercial existant ; conserver le paiement existant ; après confirmation serveur du fournisseur, activer automatiquement la campagne et fixer sa période payée ; ne plus diffuser après son échéance.
- Fichiers autorisés : `server/services/campaign-moderation.js`, `server/services/economy-activators.js`, `server/services/index.js`, `server/routes/index.js`, `server/services/agency-subscriptions.js`, `public/js/pages/campaigns.js`, `public/js/pages/formules.js`, `public/css/campaigns.css`, tests et suivis TASK-052.
- Branche dédiée : `feature/task-sponsored-campaign-payment-after-approval-2026-12-17`, basée sur le HEAD d'intégration `344a881741463a1edf5f7459b66fdde22ffe5124`.
- Exclusions : aucune modification de `main`, aucune fusion par l'agent, aucune migration, aucun changement de prix ou activation des produits, aucun paiement réel, aucune opération Neon/Render/production et aucun déploiement.
- État : implémentation sur branche dédiée ; PR #328 ouverte en brouillon vers la branche d'intégration ; Docker et Service Worker réussis, tests CI #5996 encore en cours ; fusion réservée au propriétaire.
- Expiration : fusion ou fermeture de la PR dédiée.

### CORR-OWNER-CAMPAIGN-FILTER-001 — filtres réels des dossiers publicitaires Owner Center
- Date : 17/12/2026.
- Formulation exacte du propriétaire : « oui vous etes autorisé », en réponse à la demande de finaliser la correction, ajouter les tests PostgreSQL et ouvrir une PR vers la branche d'intégration.
- Niveau : A — correction applicative réversible, test PostgreSQL ciblé, documentation de suivi, PR et contrôle CI ; fusion réservée au propriétaire.
- Périmètre : rendre « Tous les dossiers » réellement exhaustif ; filtrer sur le statut réel de `ika_campaign_moderation_cases.status` ; proposer tous les statuts métier présents dans le flux de modération ; conserver la priorité d'affichage des dossiers actifs ; ajouter une vérification PostgreSQL de la liste complète et des filtres individuels.
- Fichiers de code autorisés : `server/services/campaign-moderation.js`, `public/js/owner/v-modules.js`, `test/campaign-moderation-pg.test.js` ; suivi : `AI_CONTROL/04_HANDOVER/LIVE.md`, `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, présent registre.
- Branche dédiée : `fix/owner-center-campaign-moderation-status-filters-2026-12-17`, basée sur le HEAD d'intégration vérifié `9710bb62558a16f30ae2cf3d70bd620ec1c3f362`.
- Exclusions : aucune modification de `main`, aucune fusion par l'agent, aucune migration, permission, règle métier, dépendance, donnée, opération Neon/Render/production ou déploiement.
- État : correction et test ajoutés avant confirmation ; autorisation maintenant reçue pour finaliser, vérifier, documenter et ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`.
- Expiration : fusion ou fermeture de la PR dédiée.


### CORR-TASK015-OPEN-CASE-001 — bouton « Ouvrir le dossier » des transactions
- Date : 17/12/2026.
- Formulation exacte du propriétaire : « diagnostiquer et corriger ce bouton, puis à soumettre une PR ».
- Niveau : A — diagnostic, correction frontend réversible, tests de contrat et PostgreSQL, documentation de suivi, ouverture de PR et contrôle CI ; fusion réservée au propriétaire.
- Périmètre : fiabiliser le clic « Ouvrir le dossier » dans les cartes de transactions ; protéger le défilement contre les incompatibilités WebView ; fournir un état de chargement, une erreur visible et une possibilité de réessayer ; tester la lecture détaillée autorisée pour le propriétaire et la contrepartie.
- Fichiers applicatifs autorisés : `public/js/pages/transactions.js`, `public/sw.js` (constante VERSION générée uniquement), `test/transactions-pg.test.js`, `test/transactions-ui-contract.test.js` ; suivi : `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/04_HANDOVER/LIVE.md`, présent registre.
- Base : branche d'intégration `Nouvelle/Conception_de_sponsoring`, HEAD `2b942655b6e49807b08d4d2be3e51418538250a8`.
- Branche dédiée : `fix/task-015-open-transaction-case-button-2026-12-17`.
- Exclusions : aucune modification de `main`, aucune fusion par l'agent, aucune migration, donnée, permission, API métier, règle financière, dépendance, workflow, opération Neon/Render/production, déploiement ou paiement réel.
- État : correctif et assertions ajoutés ; tests locaux non exécutés ; CI à vérifier sur le HEAD final de la PR.
- Expiration : fusion ou fermeture de la PR dédiée.

### TASK-053 — prolongation manuelle des campagnes publicitaires (question 41)
- Date : 19/12/2026.
- Formulation exacte du propriétaire : « Pour la question 41 du cahier des charges IKA SÔ, je valide l'option A — prolongation manuelle. Continuez. »
- Niveau : A — correction applicative réversible sans migration, tests PostgreSQL et UI, documentation, branche dédiée, PR vers la branche de test et suivi CI ; fusion réservée au propriétaire.
- Décision métier : aucune prolongation ou aucun prélèvement automatique. Après expiration, l'annonceur peut choisir manuellement une nouvelle durée et payer une nouvelle commande. La campagne reprend uniquement après confirmation serveur du paiement et recontrôle de la dernière approbation.
- Périmètre : permettre une nouvelle commande sur la campagne existante uniquement après expiration effective ; réutiliser le catalogue et le paiement existants ; préserver les commandes antérieures ; empêcher une prolongation anticipée ou une activation si la dernière modération n'est plus approuvée ; afficher l'action depuis l'espace annonceur.
- Fichiers applicatifs autorisés : `server/services/campaign-moderation.js`, `server/services/economy-activators.js`, `public/js/pages/campaigns.js`, `test/campaign-moderation-pg.test.js`, `test/campaign-moderation-ui.test.js` ; documentation : `CAHIER_DES_CHARGES.md`, `AI_CONTROL/03_TASKS/TASK-053_PROLONGATION_MANUELLE_PUBLICITE.md`, `AI_CONTROL/03_TASKS/TASK_BACKLOG.md`, `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et présent registre.
- Base : branche d'intégration `Nouvelle/Conception_de_sponsoring`, HEAD vérifié `2ee07a282ee36f74da2c4b8d5a2ea759b3ba098a`.
- Branche dédiée : `feat/task-053-manual-campaign-renewal-2026-12-19`.
- Exclusions : aucune migration, nouvelle dépendance, modification de `main`, fusion par l'agent, activation de produits, paiement réel, opération Neon/Render/production ou déploiement.
- État : correction et tests ajoutés sur la branche dédiée ; tests locaux non exécutés ; CI à vérifier sur le dernier HEAD de la PR.
- Expiration : fusion ou fermeture de la PR dédiée.


### CORR-HEADER-I18N-002 — correction des vérifications de la PR #335
- Date : 20/12/2026.
- Formulation exacte du propriétaire : « corrigez PR n°335 et ses vérifications en échec avant de continuer ».
- Niveau : A — correction réversible du test de contrat et de l'empreinte du Service Worker, vérifications CI et documentation ; fusion réservée au propriétaire.
- Périmètre : corriger les deux échecs constatés sur le run CI `50582573764` de la PR #335 : assertion de `test/login-langue-selecteur.test.js` trop stricte sur les espaces de formatage et version du cache dans `public/sw.js` devenue périmée après les modifications JavaScript.
- Branche de travail : `fix/sponsoring-language-header-flicker`, PR #335 vers `Nouvelle/Conception_de_sponsoring`.
- Modifications autorisées : adapter les assertions à l'espacement JavaScript sans affaiblir le contrôle du comportement ; actualiser la constante VERSION à la valeur attendue par `scripts/stamp-sw.mjs --check` ; actualiser les suivis.
- Exclusions : aucune modification de `main`, aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration, donnée ou dépendance modifiée.
- Diagnostic initial : job `test` en échec (1 échec sur 1 294 tests, 1 293 réussis) ; job `docker` réussi ; job `service-worker` en échec pour empreinte périmée.
- État : corrections poussées sur la branche de la PR ; CI de confirmation à contrôler sur le HEAD final.
- Expiration : fusion ou fermeture de la PR #335.


### CORR-HEADER-BOOTSTRAP-001 — correction des contrôles CI de la PR #336
- Date : 20/12/2026.
- Formulation du propriétaire : « oui », en réponse à la demande de corriger les deux échecs CI de la PR #336 sur sa branche, mettre à jour le suivi et relancer les vérifications.
- Niveau : A — correction d'un test de contrat, actualisation de l'empreinte générée du Service Worker, suivi et CI ; fusion réservée au propriétaire.
- Périmètre : corriger le motif de test qui ne reconnaissait pas `async function render(force = false)` ; mettre `public/sw.js` à l'empreinte attendue `ika-so-0b814503d4`.
- Branche : `fix/header-single-bootstrap-and-i18n`, PR #336 vers `Nouvelle/Conception_de_sponsoring`.
- Exclusions : aucune modification de `main`, aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration, dépendance, donnée ou configuration modifiée.
- État : correctifs poussés dans `test/i18n.test.js` et `public/sw.js` ; CI de confirmation en attente.
- Expiration : fusion ou fermeture de la PR #336.


### CORR-HEADER-FLICKER-001 — correction de la PR #337
- Date : 20/12/2026.
- Formulation du propriétaire : « oui », après présentation de l'échec CI de la PR #337.
- Niveau : C (correction technique de la PR existante, sans migration ni opération de production).
- Opérations autorisées : corriger l'empreinte du Service Worker sur la branche `fix/header-resize-observer-loop`, mettre à jour les fiches de suivi et relancer/vérifier la CI.
- Exclusions : aucune fusion, aucun déploiement, aucune modification de `main`, aucune opération Render/Neon/production, aucune modification de données ou migration.
- État : correction poussée (`f0d6bded98d49312978c5a34f8570f77f9bc8238`) ; CI finale à confirmer.


### CORR-HEADER-FLICKER-001 — PR #337 (clôture)
- Date : 20/12/2026.
- Formulation du propriétaire : « oui » après diagnostic des contrôles CI en échec.
- Niveau : C — correction du Service Worker sur la branche de PR et mise à jour des fiches de suivi.
- Opérations réalisées : empreinte Service Worker corrigée ; CURRENT_TASK, LIVE et registre mis à jour ; CI relancée et vérifiée.
- Résultat : HEAD final `c615e61c0c3201751829d9c00ef3d5a177d9396b`, CI #6128 entièrement réussie (test PostgreSQL, Docker, Service Worker). PR #337 fusionnée par une action GitHub distincte le 20/12/2026 à 08:08 UTC (merge commit `8c3f12685fff0ce2c3138faeab784bc171466484`) ; l'agent n'a pas exécuté la fusion.
- Exclusions respectées par l'agent : aucun déploiement, aucune opération Render/Neon/production, aucun paiement réel.


### TASK-016 — extension de la reprise automatique après modération
- Date : 2026-12-20.
- Formulation exacte du propriétaire : « la reprise soit automatique même après une suspension pour modération, dès que l'annonce est rétablie et validée comme publiable, sans intervention supplémentaire du Superadmin ».
- Niveau : C en raison de la migration additive 137 ; préparation de code, tests, documentation et PR autorisée ; fusion réservée au propriétaire.
- Périmètre : étendre le cycle existant `listingExpiry.runDue()` pour reprendre automatiquement les campagnes payées en pause `LISTING_REVIEW`, uniquement si l'annonce est republiée, visible et non expirée ; conserver le gel du temps payé ; journaliser avec l'événement `RESUMED_LISTING_RESTORED` ; tester le parcours PostgreSQL ; préparer migration 137 et rollback.
- Décisions conservées : aucun remboursement/remplacement automatique ; aucune reprise tant que l'annonce n'est pas publiable ; les pauses manuelles ne sont pas concernées ; aucune décision de modération n'est contournée. La reprise manuelle reste soumise à la permission Superadmin prévue par le code existant.
- Exclusions : aucune fusion vers `main`, aucune fusion de PR sans clic du propriétaire, aucun déploiement, aucune exécution de migration sur base réelle, aucun accès/changement Neon ou Render, aucune donnée réelle ni paiement/SMS réel.
- Branche de travail : `fix/task-016-auto-resume-moderation-2026-12-20`, base `Nouvelle/Conception_de_sponsoring`.
- État : code et test préparés ; CI à vérifier sur le HEAD final ; migration uniquement préparée.


### TASK-050 — moteur de ciblage publicitaire
- Date : 21/12/2026. Formulation du propriétaire : « applique ces cinq règles pour développer le moteur de ciblage publicitaire de TASK-050 ».
- Niveau : C, car le plafonnement de fréquence nécessite la migration additive 138 ; fusion réservée au propriétaire.
- Règles validées : territoire pays/ville/commune/quartier ; catégorie ; audience limitée au contexte de navigation et aux catégories consultées ; limitation de fréquence ; équité entre annonceurs sans priorité budgétaire.
- Périmètre : champs territoriaux complémentaires, validation stricte de l'audience, sélection serveur tenant compte des contextes et catégories, cookie visiteur aléatoire HTTP-only avec stockage du seul hash SHA-256, plafond initial de trois impressions par campagne et par visiteur sur 24 heures, un quota de campagnes par annonceur selon le nombre d'annonceurs éligibles : priorité à une diffusion par annonceur avant toute répétition et rotation selon les impressions/dernière diffusion.
- Fichiers : `server/services/stats.js`, `server/routes/index.js`, `server/services/campaign-moderation.js`, `public/js/pages/campaigns.js`, `public/js/components/sponsored-placement.js`, `test/campaign-placement-ui.test.js`, migration 138 et son rollback, suivis de tâche.
- Exclusions : aucune donnée sensible, aucun profilage personnel, aucune tarification/budget/paiement supplémentaire, aucune modification de `main`, aucune fusion sans clic du propriétaire, aucun déploiement, aucune migration réelle ni opération Render/Neon/production.
- Branche de travail : `feat/task-050-audience-targeting-engine-2026-12-21`, issue de `Nouvelle/Conception_de_sponsoring`.
- État : développement en cours ; tests et CI à vérifier sur le HEAD final.


### Résolution documentaire des conflits — 22/12/2026
- PR #350 est devenue non fusionnable après fusion de PR #349, qui avait modifié simultanément `LIVE.md`, `ETAT_REPRISE_AGENT.md` et `SUIVI_EXECUTION.md`.
- Autorisation documentaire initiale : mise à jour des suivis uniquement, sans code, migration, donnée, production, déploiement, modification de `main` ni fusion.
- Résolution retenue : nouvelle branche créée depuis le HEAD actuel de `Nouvelle/Conception_de_sponsoring` (`a8f3929c414f9895fb522a1022123de821b108e7`) et réapplication des mises à jour sur les versions récentes des documents afin de préserver les ajouts de PR #349.
- La PR de remplacement est soumise pour revue ; fusion réservée au propriétaire.




### Réconciliation documentaire — clôture post-fusion — 22/12/2026
- PR #350 : fermée sans fusion.
- PR #351 : fusionnée dans `Nouvelle/Conception_de_sponsoring`, commit `65ac6db71446ad89a5bf318c2e6bfa5e1d08fd17`.
- CI PR #351 : run #6328 réussie ; jobs `test`, `docker` et `service-worker` réussis.
- Portée exécutée : documentation uniquement, 11 fichiers Markdown ; aucun code applicatif, migration, donnée, configuration ou environnement de production.
- La fusion documentaire clôt cette réconciliation ; elle n'autorise aucune tâche applicative supplémentaire, migration, déploiement ou intervention Neon/Render.


### Constat post-fusion GitHub — 22/12/2026
- Après le contrôle précédent, GitHub indique PR #266 fermée/fusionnée vers `main`, PR #353 fermée/fusionnée et PR #354 fermée/fusionnée.
- Les commits/fusions sont consignés dans les suivis comme états observés sur GitHub ; cette constatation ne prétend pas établir qui a déclenché ces actions.
- PR #266 comprend les migrations 135, 137, 138 et 139 ; leur application sur Neon n'est pas attestée.
- La présente mise à jour est documentaire uniquement. Elle n'accorde aucune autorisation nouvelle de fusion, de migration, de déploiement ou d'opération de production.


### TASK-015 — historique des confirmations et anti-doublons — 24/12/2026
- Formulation du propriétaire : « continuez », en réponse à la demande explicite de poursuivre ces deux corrections fonctionnelles sans migration.
- Niveau A : correction applicative réversible, test PostgreSQL ciblé, branche dédiée, PR et suivi CI ; fusion réservée au propriétaire.
- Périmètre autorisé : historiser les confirmations des deux parties dans `ika_transaction_history` sans transition fictive ; rendre chaque confirmation idempotente ; empêcher la création concurrente de dossiers non annulés pour la même annonce et la même contrepartie avec verrouillage transactionnel de l'annonce et réponse HTTP 409.
- Fichiers : `server/services/transactions.js`, `test/transactions-pg.test.js`, `AI_CONTROL/03_TASKS/TASK-015_TRANSACTIONS.md`, présent registre.
- Branche : `fix/task-015-confirmation-history-dedup-2026-12-24`, base `main` vérifiée au commit `2c87d8dffce636503db553fa5897d5dc53511596`, PR #361.
- Exclusions : aucune migration, aucun changement de schéma, permission, commission, journal financier, donnée existante, fusion, déploiement, opération Neon/Render/production ou paiement réel. Les accès transversaux des agences restent hors périmètre.
- État : implémentation et test ajoutés ; CI du HEAD final à confirmer.
- Expiration : fusion ou fermeture de la PR #361.


### MIGRATION-STORAGE-ADVERTISER-DOCS — pièces des demandes annonceur — 29/12/2026
- Formulation du propriétaire : poursuite de la migration effective de tous les fichiers applicatifs vers Supabase Storage.
- Niveau A : migration applicative réversible, stockage privé, conservation de la lecture historique, tests, branche dédiée et PR ; fusion réservée au propriétaire.
- Périmètre : pièces jointes « Devenir annonceur », upload et lecture via le bucket privé `private-documents`, injection de l'adaptateur, compensation des échecs, adaptation de la rétention pour ne jamais effacer une référence SQL si la suppression Supabase échoue.
- Branche : `feature-advertiser-documents-supabase-storage-2026-12-29`, base `Nouvelle/Conception_de_sponsoring` au commit `46cabeaad6337b6cae84082281a5a6aac543e735`. PR #392 vers la branche de test.
- Exclusions : aucune migration SQL, aucun déplacement/suppression de fichiers historiques, aucune purge exécutée, aucune modification de `main`, aucune opération Render/Neon/Supabase, aucun déploiement ou paiement réel.
- État : code et tests poussés ; CI #52454072946 à confirmer. PR non fusionnée.
- Expiration : fusion ou fermeture de la PR #392 par décision du propriétaire.


### Correctif du nettoyage des fichiers orphelins — garde-fous de schéma (29/12/2026)
- Formulation du propriétaire : « continuez », à la suite de la demande de simulation en lecture seule et de l'accord sur la prochaine étape technique.
- Niveau : A. Périmètre autorisé : branche dédiée, correction de `server/lib/orphan-files.js`, tests ciblés, suivi et PR vers `Nouvelle/Conception_de_sponsoring`.
- Exclusions : aucune suppression réelle, aucune migration, aucune modification de données Supabase/Neon, aucune opération Render, aucun déploiement, aucune fusion et aucune modification de `main`.
- Objectif : faire échouer simulation et suppression si une table de référence attendue manque ; intégrer les références de `ika_transaction_proofs.file_id` et `ika_publications.image_url`.
- État : code et tests préparés sur `fix/orphan-files-reference-guards-2026-12-29` ; CI à vérifier.

### Cloche « Alertes et invitations » (31/12/2026)
- Formulation du propriétaire : « Mettre en place sur le depot sur branche », avec le correctif joint.
- Niveau A. Périmètre : appliquer le correctif sur la branche `fix/cloche-alertes-invitations`, tester et pousser.
- Exclusions : aucune fusion, aucun déploiement, aucune migration.
