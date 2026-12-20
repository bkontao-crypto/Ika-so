# Journal des décisions

Les décisions ci-dessous sont celles de l'utilisateur, énoncées dans la mission d'initialisation du 2026-11-29 (le pack lui-même a été ajouté au dépôt ce jour-là). La date exacte de la décision d'origine n'est pas connue.

| Date | Décision | Décideur | Portée |
|---|---|---|---|
| 2026-11-29 | Tous les agents sont généralistes ; aucun rôle spécialisé | Utilisateur | Organisation des agents |
| 2026-11-29 | Relais uniquement après pause explicite ou fin de session | Utilisateur | Continuité |
| 2026-11-29 | Prochain agent choisi manuellement | Utilisateur | Contrôle des relais |
| 2026-11-29 | Un seul agent actif/écrivain à la fois par tâche/branche | Utilisateur | Prévention des conflits |
| 2026-11-29 | Fusion contrôlée après approbation explicite | Utilisateur | GitHub |
| 2026-11-29 | GitHub est la mémoire commune ; pas de dépendance à l'historique d'une conversation | Utilisateur | Mémoire de travail |
| 2026-11-29 | Fiche de relais active = `ETAT_REPRISE_AGENT.md` ; verrou = `CURRENT_TASK.md` ; `CURRENT_HANDOVER.md` = pointeur (recommandation de l'agent, acceptée par « faites toutes vos recommandations ») | Utilisateur | Relais et verrou |
| 2026-11-29 | Priorité : sécurité et données, décisions validées, AI_CONTROL pour le processus, directive générale pour le style (recommandation de l'agent, acceptée) | Utilisateur | Précédence des documents |
| 2026-11-29 | Workflows et production hors périmètre de TASK-000 | Utilisateur (périmètre énoncé avant accord) | Périmètre |
| 2026-11-29 | TASK-000 fusionnée (PR n°45, 18h28 UTC) | Utilisateur | Activation du système |
| 2026-11-29 | Plan de clôture de TASK-000 accepté en entier, documentation uniquement (TASK-005) | Utilisateur | Suivi |
| 2026-11-29 | Souhait exprimé : après accord sur une tâche, les agents codent, testent, ouvrent la PR, fusionnent et suppriment la branche fusionnée | Utilisateur | Autonomie des agents |
| 2026-11-29 | Autonomie cadrée en trois niveaux : A (PR, l'utilisateur fusionne), B `CORRIGER+FUSIONNER` (fusion après contrôle `test` réussi, suppression de la branche de la tâche), C (migrations, production, workflows, dépendances : clic personnel) ; carte de relais `LIVE.md` ; fiche de reprise allégée (TASK-006) | Utilisateur (choix du formulaire « Relais + niveaux A/B/C ») | Autonomie et relais |
| 2026-11-29 | Désactiver le déploiement automatique sur Render ; l'utilisateur déploie lui-même (réglage non vérifié par un agent) | Utilisateur | Déploiement |

| 2026-12-20 | Reprise automatique d'une campagne payée après suspension de modération, dès que l'annonce est republiée, visible et non expirée ; temps payé gelé et aucun remboursement automatique | Utilisateur | TASK-016 |
