# Tâche en cours

- Statut : aucune tâche active autorisée.
- Dernière clôture : TASK-014, étapes 1 à 4, fusionnées ; synchronisation documentaire PR n°93 fusionnée dans `main`.
- Commit de clôture documentaire : `9b1e80a1f50c0c4bdaac8131f2dc054305d8acde` (2026-12-01 à 06:01:38 UTC).
- Dernière étape technique : PayDunya PUSH (PR n°92), migration additive 111 ; CI finale avant fusion : workflow n°1191, `npm ci`, `stamp-sw:check`, `npm test` **813/813**, 0 échec, 0 ignoré.
- Aucun déploiement, migration de production, appel PayDunya, paiement réel ou activation de réglage n'est confirmé. Les interrupteurs de retraits restent coupés par défaut.
- Limites restantes avant toute ouverture réelle : recette navigateur ; confirmation réglementaire au Mali ; reprise contrôlée des commissions (TASK-012 étape 4) ; clarification et essais supervisés PayDunya. La disponibilité d'une sandbox PUSH v2 n'est pas confirmée.
- Prochaine action : attendre une instruction explicite du propriétaire pour choisir la prochaine tâche. Ne démarrer aucun développement ni déploiement de sa propre initiative.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et ce fichier.
2. Vérifier l'autorisation, le niveau (A, B ou C), les branches, commits récents et PR ouvertes.
3. Mettre à jour ce verrou et `LIVE.md` au premier commit de la branche dédiée.
4. Avant la PR finale, rendre l'état exact après fusion et préciser la prochaine action.

## Actions du propriétaire en attente
- Choisir et autoriser la prochaine tâche du backlog.
- Avant tout déploiement : sauvegarde ou branche Neon, vérification des migrations et déploiement manuel autorisé.
- Avant toute ouverture réelle des retraits : recette navigateur, confirmation réglementaire au Mali par un comptable ou un juriste, reprise contrôlée des commissions après sauvegarde/branche Neon, puis validation et essais supervisés PayDunya.
- Confirmer les réglages GitHub et Render (Auto-Deploy désactivé).
