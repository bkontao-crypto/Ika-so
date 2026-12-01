# Tâche en cours

- ID et titre : TASK-014 étape 3, écrans des retraits (espace de l'apporteur et rubrique « Retraits » de l'Owner Center).
- Statut : `EN COURS`
- Agent actif : Claude (session de chat, écriture via l'API GitHub, sans exécution locale ni navigateur)
- Branche : `feature/task-014-etape3-ecrans` (depuis `main` au commit `fe7df4a`)
- Autorisation : « CONTINUER TASK-014 étape 3 (écrans) », réponse du propriétaire du 2026-12-01. Niveau A (aucune migration, aucune route serveur nouvelle, aucun changement de `public/sw.js`). Fusion par le clic du propriétaire. Étape 4 (API fournisseur) non autorisée.
- Périmètre : `public/js/core/payout-format.js`, `public/js/owner/v-payouts.js`, menu et routage de `public/js/owner/main.js`, `public/js/pages/apporteur-retraits.js`, branchement dans `public/js/pages/apporteur.js`, tests, documentation. Aucun changement de `server/`.
- Prochaine action exacte : recette navigateur par le propriétaire (clair, sombre, mobile, état vide), puis décision de fusion. CI réussie sur le SHA `424f714` : 796/796 tests ; commits suivants limités aux fiches de suivi.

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
