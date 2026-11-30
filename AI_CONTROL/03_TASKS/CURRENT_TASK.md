# Tâche en cours

- ID et titre : aucune tâche active. Dernière tâche : TASK-012 étape 2 (commissions d'apporteurs au journal, migration 108), PR n°71, niveau C : `PRÊTE À VALIDER`, fusion par le propriétaire seulement. Vérifiée en bac à sable le 2026-11-30 (`npm test` 752/752, migration 108 aller-retour-aller).
- Statut : aucune tâche `EN COURS`
- Agent actif : aucun
- Branche : aucune (si la PR n°71 n'est pas encore fusionnée : `feature/task-012-etape2-journal`)
- Autorisation : aucune pour une nouvelle tâche. Une tâche du backlog n'est pas autorisée tant que l'utilisateur ne l'a pas dit.
- Niveau d'accord : sans objet
- Périmètre : néant
- Prochaine action exacte : le propriétaire relit et fusionne la PR n°71 ; puis attendre l'autorisation de TASK-012 étape 3 (écrans) ou étape 4 (reprise de l'historique), fiche `AI_CONTROL/03_TASKS/TASK-012_PORTEFEUILLES.md`. Production : Auto-Deploy de Render désactivé ; migrations 106, 107 et 108 non en ligne tant qu'un déploiement manuel n'a pas eu lieu, précédé d'une sauvegarde ou d'une branche Neon.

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
