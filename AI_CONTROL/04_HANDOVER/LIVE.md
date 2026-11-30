# Carte de relais (à écraser après chaque étape)

Premier fichier à lire pour reprendre une tâche interrompue, même en fin de tâche. L'agent l'écrase (aucun historique ici, 25 lignes au plus), puis commit et push, après chaque étape terminée et avant de lancer la suivante.

- Tâche : aucune en cours. TASK-012 étape 4 (reprise des commissions) : code FUSIONNÉ (PR n°74, 2026-11-30, 22h09 UTC, commit `d79d121`), contrôle `test` de GitHub réussi (2 contrôles, détail non lu)
- Niveau d'accord : C pour l'opération de données (exécution du script) ; rien d'autorisé pour l'agent au-delà du code déjà fusionné
- Agent et session : Claude (chat claude.ai, 2026-11-30), sans exécution locale
- Branche, PR, dernier commit poussé : `docs/task-012-etape4-etat` (depuis `main` `d79d121`), PR n°75 ouverte (documentation seule)
- Étapes :
  - [x] PR n°74 fusionnée par le propriétaire (code, test, documentation de la reprise)
  - [x] contrôle `test` de la PR n°74 : 2 contrôles réussis, confirmé par le propriétaire (« fait sur GitHub, bien passé »)
  - [x] fiche de reprise, verrou et relais remis à jour (PR n°75)
  - [ ] exécution du script de reprise : jamais confirmée ; d'abord en simulation sur une copie ou une branche Neon, après sauvegarde
  - [ ] écriture en production : seulement avec l'accord du propriétaire, interrupteur `referral_journal` activé
- Prochaine action exacte : le propriétaire fusionne la PR n°75 et décide de la simulation de la reprise ; l'agent ne lance rien sans autorisation.
- Modifications locales non poussées : aucune
- Blocage ou décision attendue de l'utilisateur : fusion de la PR n°75 ; décision d'exécuter la simulation puis l'écriture
- Points d'attention pour l'agent entrant : le script réutilise `referralJournal.sync` ; il refuse d'écrire si `referral_journal` est coupé ; l'écriture de reprise est datée du jour de la reprise ; mode d'emploi dans `docs/REPRISE_COMMISSIONS_JOURNAL.md`. La branche `feature/task-008-journal-lecture-code` d'une session précédente (doublon des PR n°53 et n°54) n'existe plus : ne rien en récupérer.
- Dernière mise à jour (UTC) : 2026-11-30
