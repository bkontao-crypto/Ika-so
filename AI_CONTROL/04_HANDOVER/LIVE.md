# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : TASK-002 lot 1, journal financier (migration 106), correction du contrôle `test`
- Niveau d'accord : C (voir `02_RULES/AUTONOMY_LEVELS.md`)
- Agent et session : Claude (claude.ai, projet « Ika So »), reprise de la PR n°49
- Branche, PR, dernier commit poussé : `feature/task-002-journal-financier`, PR n°49 (brouillon), commit de correction du test
- Lot en cours : 1 sur 1
- Étapes :
  - [x] verrou
  - [x] cause trouvée : `drop database ... with (force)` coupe les connexions restantes, le client pg lève une exception non rattrapée
  - [x] test corrigé (nettoyage identique aux autres tests PostgreSQL)
  - [ ] contrôle `test` de la PR n°49
- Prochaine action exacte : lire le résultat du contrôle `test` ; s'il est vert, l'utilisateur décide de sortir la PR du brouillon
- Points non traités (à décider) : ordre des retours arrière 106 avant 101 et 100 ; `provider_ref` du remboursement vide si la référence arrive après le changement de statut
- Modifications locales non poussées : aucune
- Tests : non exécutés par l'agent (pas d'accès à PostgreSQL) ; résultat attendu sur la PR
- Blocage ou décision attendue de l'utilisateur : fusion de la PR (niveau C)
- Dernière mise à jour (UTC) : 2026-11-29
