# Tâche en cours — TASK-036 / Lot 1 : paramètres canoniques

- Date : 09/12/2026.
- Statut : **LOT 1 RÉALISÉ — CI #48381018358 réussie ; PR #220 en brouillon, non fusionnée**.
- Référence : TASK-035 validée par le propriétaire ; Lot 1 autorisé explicitement le 09/12/2026.
- Base : main, commit `3faab63a6498f4059dbb956ade9a6a1b8cce95c9`.
- Branche : `feat/task-036-lot1-parametres-canoniques-2026-12-09`.
- Fiche : `AI_CONTROL/03_TASKS/TASK-036_LOT1_PARAMETRES_CANONIQUES.md`.
- Périmètre : éditeur canonique du logo ; consentement analytique unique dans /profil ; renvois Paiement en ligne et Badge Étoile ; source commune des valeurs par défaut de l'accueil ; distinction nom de marque / titre SEO.
- Modifications réalisées : module commun de valeurs par défaut utilisé par le serveur, `home.js`, `home-sections.js` et l'Owner ; logo à écriture unique via `site-header` ; route historique déléguée ; `stats.saveLogo` supprimé ; liens Paiement/Badge corrigés dans les deux registres ; consentement analytique clarifié ; libellés marque/SEO distingués ; tests adaptés et ajoutés.
- Exclusions : lots 2 à 7 ; SQL/migrations/données ; secrets ; Render/Neon/production ; fournisseurs ; fusion et déploiement.
- Tests : `npm ci`, `npm run stamp-sw:check` et `npm test` réussis sur le HEAD `4b4161c8b4d5b2c2ff3861078604d767d5d621b7` (CI #48381018358). Recette navigateur/Android et production non exécutées.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/220 (brouillon, non fusionnée).
- Prochaine action : revue propriétaire de la PR #220 ; aucune fusion, aucun déploiement sans nouvel accord explicite.
- Tâche précédente : TASK-035, documentation validée et PR #219 fusionnée dans main le 09/12/2026 à 18:39:14 UTC (commit `3faab63a6498f4059dbb956ade9a6a1b8cce95c9`).
- ROADMAP-PHASE0 : toujours partielle et suspendue ; non clôturée par TASK-035 ou TASK-036.
