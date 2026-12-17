# Relais IKA SÔ — 17/12/2026 — CORR-HEADER-001

- Dépôt : `bkontao-crypto/Ika-so`.
- PR #324 fusionnée par le propriétaire ; CI post-fusion run `50128576327` réussie.
- Intégration de départ : `Nouvelle/Conception_de_sponsoring`, commit `590545d7843514209ff81cb543eb05cac0efe210`. PR #266 reste ouverte vers `main`, hors de cette correction.
- Problème : l’en-tête se reconstruisait plusieurs fois au démarrage ; `mount()` remplaçait tous ses enfants.
- Branche dédiée : `fix/header-double-render-2026-12-17`.
- Correction préparée : premier rendu du chrome après bootstrap complet ; aucun rendu concurrent depuis `onSession` ou `loadHeader()` pendant le démarrage ; mises à jour ultérieures conservées.
- Test statique de non-régression ajouté dans `test/header-responsive.test.js`.
- Fichiers applicatifs : `public/js/app.js`, `public/js/components/chrome.js`. Suivis : CURRENT_TASK et APPROVALS.
- Prochaine action : contrôler la CI sur le dernier HEAD, relire le diff, puis ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`.
- Tests locaux et recette visuelle navigateur : non exécutés. Aucun changement de `main`, aucune fusion, aucun déploiement ou accès production.

