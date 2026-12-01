# Tâche en cours

- ID et titre : TASK-014 étape 4 — intégration API de déboursement PayDunya (Orange Money Mali uniquement).
- Statut : `EN COURS`
- Agent actif : ChatGPT (session de chat, écriture via API GitHub ; tests locaux et navigateur non exécutés ici)
- Branche : `feature/task-014-etape4-paydunya`
- Autorisation : « oui », réponse du propriétaire du 2026-12-01 après proposition PayDunya, Orange Money Mali automatique, Wave/Moov manuel. Niveau C si migration additive ; PR proposée, fusion réservée au propriétaire.
- Périmètre : adaptateur PayDunya PUSH, mode fournisseur derrière `payout_provider`, Orange Money Mali seulement ; Wave/Moov restent manuels ; stockage durable de l'état fournisseur, idempotence, vérification serveur des statuts et tests simulés.
- Exclusions : aucun paiement réel, aucune activation d'interrupteur, aucun secret dans Git, aucun changement Render/Neon/production, aucune fusion de PR.
- Dernière réalisation : PR n°90 fusionnée dans `main` le 2026-12-01 ; commit de fusion `7d3523a`.
- Vérification CI : workflow GitHub n°1087 sur le SHA `976659d` réussi : `npm ci`, `npm run stamp-sw:check`, `npm test` (796/796, 0 échec, 0 ignoré).
- Limite restante : recette navigateur (clair/sombre, ordinateur/mobile, état vide) non effectuée dans cette session. Aucun déploiement ni paiement réel.
- Dernière action : PR n°92 ouverte, CI GitHub n°1180 réussie sur le SHA `5bd7378a85f8f17432b5b0fc6ca65e20509aaa3b` : `npm ci`, `stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré.
- Prochaine action exacte : revue de la PR n°92 par le propriétaire. Ne pas fusionner sans son accord. Recette navigateur et tests réels PayDunya restent séparés.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106 à 109 (et 110 après fusion).
