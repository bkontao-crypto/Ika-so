# Relais IKA SÔ — 20/12/2026 — CORR-HEADER-I18N-002

- Demande propriétaire : corriger la PR #335 et ses contrôles en échec avant de poursuivre.
- PR #335 : `fix/sponsoring-language-header-flicker` vers `Nouvelle/Conception_de_sponsoring`.
- Diagnostic CI initial : test 1/1 294 en échec (assertion trop stricte sur les espaces du sélecteur), Docker réussi, empreinte Service Worker périmée.
- Corrections poussées : assertions de `test/login-langue-selecteur.test.js` tolérantes aux espaces ; version du cache `public/sw.js` actualisée à la valeur attendue par le script de contrôle.
- Fichiers applicatifs modifiés dans cette correction : `test/login-langue-selecteur.test.js`, `public/sw.js`. Aucun changement de logique métier.
- Migrations, dépendances, données, Neon, Render et production : aucun changement.
- Dernier HEAD connu avant mise à jour des suivis : `1ebd59c0c2d6794e573f15f5f8d64453d18e1887`.
- Prochaine action : contrôler la nouvelle exécution CI sur le HEAD final et corriger tout échec restant. Fusion réservée au propriétaire ; aucun changement de `main`.
