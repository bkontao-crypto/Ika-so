# Tâche en cours

- ID et titre : clôture documentaire de TASK-014 après fusion de l'étape 4 PayDunya.
- Statut : `EN REVUE` — synchronisation des documents dans la PR n°93.
- Agent actif : ChatGPT ; modification documentaire uniquement via GitHub.
- Branche : `docs/task-014-cloture`.
- Autorisation : « CONTINUEZ » du propriétaire le 2026-12-01 ; périmètre limité à la mise à jour des suivis après fusion de la PR n°92.
- Réalisation confirmée : PR n°92 fusionnée dans `main` le 2026-12-01 à 05:43 UTC ; commit de fusion `496fa62a5bbc87afcc34cba0605f3f83a59833ee`.
- CI sur le HEAD de la PR avant fusion : workflow n°1191 réussi, `npm ci`, `npm run stamp-sw:check`, `npm test` **813/813**, 0 échec, 0 ignoré.
- Périmètre fusionné : migration additive 111, PayDunya PUSH pour Orange Money Mali uniquement ; Wave/Moov restent manuels. Aucun appel fournisseur ni paiement réel.
- Exclusions : aucun changement de code applicatif, aucune migration exécutée, aucun secret, aucune activation de réglage, aucun changement Neon/Render/production.
- Prochaine action exacte : revue et fusion par le propriétaire de la PR documentaire n°93. Ne pas fusionner sans son accord.

## Pour démarrer une tâche
1. Lire `AI_CONTROL/00_START_HERE.md`, `AI_CONTROL/04_HANDOVER/LIVE.md` et ce fichier.
2. Vérifier l'autorisation, le niveau (A, B ou C), les branches, commits récents et PR ouvertes.
3. Mettre à jour ce verrou et `LIVE.md` au premier commit de la branche dédiée.
4. Avant la PR finale, rendre l'état exact après fusion et préciser la prochaine action.

## Actions du propriétaire en attente
- Examiner/fusionner la PR documentaire n°93.
- Avant tout déploiement : sauvegarde ou branche Neon, vérification des migrations et déploiement manuel autorisé.
- Avant toute ouverture réelle des retraits : confirmation réglementaire au Mali, exécution contrôlée de la reprise des commissions et validation/tests supervisés PayDunya.
- Confirmer les réglages GitHub et Render (Auto-Deploy désactivé).
