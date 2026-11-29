# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-002 lot 1, journal financier (migration 106), correction du contrôle `test`
- Niveau d'accord : C (voir `02_RULES/AUTONOMY_LEVELS.md`)
- Agent et session : Claude (claude.ai, projet « Ika So »), reprise de la PR n°49
- Branche, PR, dernier commit poussé : `feature/task-002-journal-financier`, PR n°49 (brouillon), commit de documentation des deux points restants
- Lot en cours : 1 sur 1
- Étapes :
  - [x] verrou
  - [x] test corrigé : plus de `drop database ... with (force)` (commit `1221e5d`)
  - [x] ordre des retours arrière documenté (migration, script de retour, `scripts/rollback/LISEZ-MOI.md`)
  - [x] limite de `provider_ref` du REFUND documentée dans la migration (SQL exécutable inchangé)
  - [ ] contrôles `test` de la PR n°49 (les deux exécutions : push et pull_request)
- Prochaine action exacte : lire les deux contrôles `test` ; s'ils sont verts, l'utilisateur décide de sortir la PR du brouillon
- À faire à la fusion : ajouter 106 en tête de la liste des retours arrière de `ETAT_REPRISE_AGENT.md` §6 (pas avant : elle n'est pas fusionnée)
- Décision du propriétaire : `provider_ref` du REFUND reste vide si le fournisseur confirme après la saisie par l'équipe ; le corriger demanderait un nouveau type d'écriture (lot suivant)
- Modifications locales non poussées : aucune
- Tests : non exécutés par l'agent (pas d'accès à PostgreSQL) ; résultat attendu sur la PR
- Blocage ou décision attendue de l'utilisateur : décision ci-dessus ; fusion de la PR (niveau C)
- Dernière mise à jour (UTC) : 2026-11-29
