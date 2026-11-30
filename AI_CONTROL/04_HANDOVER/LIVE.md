# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-011 étape 3, service de répartition et écriture des parts au journal
- Niveau d'accord : C par prudence (chemin d'argent) ; fusion de cette PR seulement sur accord explicite
- Agent et session : Claude (claude.ai, projet « Ika So »)
- Branche, PR, dernier commit poussé : `feature/task-011-service-repartition` (depuis `main` au commit `e4fba2d`), PR à ouvrir, commit du verrou
- Lot en cours : 1 sur 1
- Étapes :
  - [x] PR n°62 (migration 107) fusionnée sur demande explicite, commit `e4fba2d` ; 2 contrôles `test` réussis sur `1718d44`
  - [x] verrou (aucune autre PR ouverte)
  - [ ] lecture de `split-rules.js`, `payments.js`, `financial-journal.js`
  - [ ] service, point d'accroche, écritures au journal, tests PostgreSQL
  - [ ] fiches : `APPROVALS.md`, backlog, fiche TASK-011, `ETAT_REPRISE_AGENT.md`
  - [ ] PR et contrôle `test`
- Prochaine action exacte : lire le code des trois fichiers ci-dessus
- Modifications locales non poussées : aucune
- Tests : aucun exécuté (pas d'accès à PostgreSQL ni à `npm test`)
- Blocage ou décision attendue de l'utilisateur : aucun
- Dernière mise à jour (UTC) : 2026-11-30
