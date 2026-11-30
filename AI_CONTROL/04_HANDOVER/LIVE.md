# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : TASK-011 étape 3, service du moteur de répartition et écriture des parts au journal
- Niveau d'accord : A (voir `02_RULES/AUTONOMY_LEVELS.md`)
- Agent et session : Claude Code (reprise du 2026-11-30), autorisation « je vous autorise l'étape 3 »
- Branche, PR, dernier commit poussé : `feature/task-011-etape3-service` (depuis `main` au commit `eb9a47b`), PR à ouvrir, dernier commit : verrou
- Étapes :
  - [x] verrou et carte de relais
  - [ ] service `server/services/revenue-split.js`, branchement à la confirmation et au remboursement des commandes
  - [ ] totaux du journal : parts en ventilation à part (décision 4)
  - [ ] tests PostgreSQL, `npm test`
  - [ ] fiches
- Prochaine action exacte : écrire le service
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : aucun
- Dernière mise à jour (UTC) : 2026-11-30
