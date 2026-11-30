# Tâche en cours

- ID et titre : TASK-012 étape 3 (écrans des portefeuilles : espace de l'apporteur, rubrique « Portefeuilles » et interrupteur `referral_journal` de l'Owner Center)
- Statut : `EN COURS`
- Agent actif : Claude (claude.ai, chat), session du 2026-11-30
- Branche : `feature/task-012-etape3-ecrans` (depuis `main` au commit `2488985`, PR n°71 fusionnée)
- Autorisation : demande explicite du propriétaire dans la conversation, 2026-11-30 (« Étape 3 », puis « Fait le toi »)
- Niveau d'accord : A (aucune migration, aucune écriture de données, aucune production) ; fusion par le propriétaire seulement
- Périmètre : `public/js/owner/v-wallets.js`, `public/js/owner/wallet-format.js`, entrée de menu dans `public/js/owner/main.js`, bloc portefeuille dans `public/js/pages/apporteur.js`, test `test/portefeuilles-ecran.test.js`, documentation. Hors périmètre : migration, serveur, reprise de l'historique (étape 4), retraits (lot 5), production, Render, Neon.
- Prochaine action exacte : écrire les écrans et le test, ouvrir la PR en brouillon, lire le résultat du contrôle `test`.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et `ETAT_REPRISE_AGENT.md`.
2. Vérifier l'autorisation de l'utilisateur, son niveau (A, B ou C) et l'absence d'agent actif (branches, PR ouvertes, commits des dernières 24 h).
3. Remplacer ce fichier et `LIVE.md`, dans le premier commit de la branche de tâche : ID, titre, statut `EN COURS`, agent, branche, autorisation, niveau, périmètre, prochaine action exacte.
4. Avant la PR finale, remettre ce fichier et `LIVE.md` à un état qui reste vrai après la fusion, car la version fusionnée devient celle de la branche principale.

## Actions du propriétaire que les agents ne peuvent pas faire
- Réglages GitHub : confirmer les règles de la branche principale et la suppression automatique des branches fusionnées.
- Confirmer que « Auto-Deploy » est sur Off dans Render.
- Adresse e-mail Git à corriger (signalée par l'audit de TASK-000).
- Sauvegarde ou branche Neon avant le déploiement des migrations 106, 107 et 108.
