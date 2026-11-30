# Tâche en cours

- ID et titre : aucune tâche active. Dernière tâche : TASK-012 étape 3 (écrans des portefeuilles et de l'interrupteur `referral_journal`), `FUSIONNÉE` le 2026-11-30 (PR n°72, commit `1d75119`). Mise à jour du verrou resté « EN COURS » après la fusion : correction documentaire seule.
- Statut : aucune tâche `EN COURS`
- Agent actif : aucun
- Branche : aucune (branche documentaire `docs/task-012-etat-apres-etape3` pour cette correction)
- Autorisation : aucune pour une nouvelle tâche. Une tâche du backlog n'est pas autorisée tant que l'utilisateur ne l'a pas dit.
- Niveau d'accord : sans objet
- Périmètre : néant
- Prochaine action exacte : attendre l'autorisation du propriétaire pour TASK-012 étape 4 (reprise unique des commissions déjà validées, script contrôlé, après sauvegarde ; opération de données, à traiter comme niveau C) ; fiche `AI_CONTROL/03_TASKS/TASK-012_PORTEFEUILLES.md`.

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
