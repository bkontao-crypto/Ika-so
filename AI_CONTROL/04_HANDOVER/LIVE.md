# Relais IKA SÔ — 17/12/2026 — CORR-HEADER-001

- Dépôt : `bkontao-crypto/Ika-so`.
- PR #324 fusionnée par le propriétaire ; CI post-fusion run `50128576327` réussie.
- Intégration de départ : `Nouvelle/Conception_de_sponsoring`, commit `590545d7843514209ff81cb543eb05cac0efe210`. PR #266 reste ouverte vers `main`, hors de cette correction.
- Problème : l’en-tête se reconstruisait plusieurs fois au démarrage ; `mount()` remplaçait tous ses enfants.
- Branche dédiée : `fix/header-double-render-2026-12-17`.
- Correction : premier rendu du chrome après bootstrap complet ; aucun rendu concurrent depuis `onSession`, `loadHeader()` ou les événements de connectivité pendant le démarrage ; mises à jour ultérieures conservées.
- Test statique de non-régression ajouté dans `test/header-responsive.test.js`.
- Le contrôle CI Service Worker a détecté une empreinte périmée ; `public/sw.js` est actualisé avec l’empreinte attendue `ika-so-a0aa81ab95`.
- PR #326 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/326.
- HEAD initial de la PR : `c73b585b89786a9ebbabb02b4f0a09f7967dda43`. Le commit de correction d’empreinte et les suivis déclenchent une nouvelle CI.
- Prochaine action : contrôler les trois jobs sur le HEAD final, corriger tout échec éventuel, puis attendre la revue/fusion du propriétaire.
- Tests locaux et recette visuelle navigateur : non exécutés. Aucun changement de `main`, aucune fusion, aucun déploiement ou accès production.

