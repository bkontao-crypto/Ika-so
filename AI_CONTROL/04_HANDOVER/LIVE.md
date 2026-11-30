# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.


- Tâche : aucune tâche active. TASK-011 (moteur de répartition) terminée et fusionnée : étapes 1 à 4 (PR n°59, 60, 62, 64, 65 ; `main` au commit `9bd5c0f`).
- Niveau d'accord : sans objet
- Agent et session : Claude Code (reprise du 2026-11-30), **pause déclarée** (limite de tokens), passation faite
- Branche, PR, dernier commit poussé : `docs/task-012-fiche-portefeuilles` (fiche TASK-012 et fiches de suivi seules, PR de documentation)
- Étapes :
  - [x] TASK-011 étapes 1 à 4 fusionnées ; `npm test` 750/750 en local ; recette navigateur de l'écran « Règles de répartition »
  - [ ] déploiement manuel sur Render, après sauvegarde ou branche Neon (décision du propriétaire)
  - [ ] prochaine tâche : à autoriser par le propriétaire
- Prochaine action exacte : aucune sans autorisation du propriétaire. Fiche `À PROPOSER` TASK-012 (lot 4 de la Phase 5, portefeuilles, §20) rédigée et décisions prises le 2026-11-30 : étape 1 (lecture des soldes, sans migration, niveau A) à autoriser.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : prochaine tâche ; date du déploiement manuel (migration 107 et moteur de répartition non en ligne : Auto-Deploy Render désactivé, déclaré le 2026-11-30)
- Points d'attention pour l'agent entrant : moteur de répartition inactif par défaut (interrupteur `revenue_split` coupé, aucune règle) ; toutes les parts des bénéficiaires sont en `PARTNER_COMMISSION` (un type de bénéficiaire demanderait une migration 108) ; seuls les paiements de commandes sont répartis ; prochaine migration libre : 108.
- Dernière mise à jour (UTC) : 2026-11-30
