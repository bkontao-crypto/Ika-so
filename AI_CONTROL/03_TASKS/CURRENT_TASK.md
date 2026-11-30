# Tâche en cours

- ID et titre : TASK-012 étape 4 — reprise unique et rejouable des commissions d'apporteurs déjà validées sans écriture au journal (script manuel, simulation par défaut)
- Statut : `EN COURS`
- Agent actif : Claude (session claude.ai, sans exécution locale : aucun `npm test` possible)
- Branche : `feature/task-012-etape4-reprise` (depuis `main` au commit `8c74fae`)
- Autorisation : demande explicite du propriétaire dans la conversation, 2026-11-30 (prompt de l'étape 4 : script de reprise, tests PostgreSQL d'idempotence, aucune exécution en production, PR en brouillon)
- Niveau d'accord : C pour l'opération de données (le code seul ne touche aucune base) ; aucune migration ; fusion et toute exécution réelle par le propriétaire seulement
- Périmètre : `server/lib/referral-backfill.js`, `scripts/reprise-commissions-journal.mjs`, `test/referral-backfill-pg.test.js`, `docs/REPRISE_COMMISSIONS_JOURNAL.md`, fiches de suivi. Hors périmètre : migration, serveur, écrans, retraits (lot 5), production, Render, Neon, exécution du script.
- Prochaine action exacte : écrire le module, le script, le test et la documentation, ouvrir la PR en brouillon, lire le contrôle `test`.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106, 107 et 108.
