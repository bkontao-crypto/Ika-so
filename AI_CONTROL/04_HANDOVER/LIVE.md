# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : aucune tâche active. TASK-011 étape 3 (service, parts au journal) est fusionnée.
- Niveau d'accord : sans objet
- Agent et session : Claude Code (reprise du 2026-11-30), fin de tâche déclarée
- Branche, PR, dernier commit poussé : `feature/task-011-etape3-service` (depuis `main` au commit `eb9a47b`)
- Étapes :
  - [x] service `server/services/revenue-split.js`, branchement sur la confirmation et le remboursement des commandes
  - [x] totaux du journal : parts en ventilation à part ; libellé « Répartition »
  - [x] tests : `test/revenue-split-pg.test.js`, doublons ; `npm test` 745/745 sur PostgreSQL 16 local
  - [x] fiches
  - [ ] étape 4 (routes et écran) : autorisation attendue
- Prochaine action exacte : aucune sans autorisation du propriétaire
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR de l'étape 3 ; autorisation pour l'étape 4 ; état de la production (Auto-Deploy Render, sauvegarde Neon) pour la migration 107
- Dernière mise à jour (UTC) : 2026-11-30
