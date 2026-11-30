# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune tâche active. TASK-012 étape 2 (migration 108) réalisée, PR n°71 `PRÊTE À VALIDER` (niveau C : fusion par le propriétaire)
- Niveau d'accord : sans objet
- Agent et session : Claude (claude.ai, 2026-11-30), session terminée après ouverture de la PR
- Branche : `feature/task-012-etape2-journal` (PR n°71)
- Étapes :
  - [x] Étape 2 : migration 108 et retour arrière, `server/services/referral-journal.js`, interrupteur, test PostgreSQL, documentation
  - [ ] Fusion de la PR n°71 par le propriétaire
  - [ ] Étape 3 (écrans) ou étape 4 (reprise de l'historique) : à autoriser
- Prochaine action exacte : aucune sans autorisation du propriétaire.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR n°71 ; déploiement manuel Render (106, 107, 108) précédé d'une sauvegarde Neon
- Points d'attention pour l'agent entrant : interrupteur `referral_journal` coupé par défaut ; une reprise est écrite même interrupteur coupé si la commission a un solde ; prochaine migration libre : 109.
- Dernière mise à jour (UTC) : 2026-11-30
