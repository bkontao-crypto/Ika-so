# Relais — 12/12/2026 — TASK-047 en cours

- Base vérifiée : dernier `main` au commit `fab02ab1788dfd00d1ffe805ad2237c19ecdecf8` ; PR #252 (axes des graphiques principaux) et PR #253 (en-tête) sont déjà fusionnées.
- PR #252 ne couvre pas les mini-courbes KPI de l'Observatoire : `v-observatory.js` dessinait encore des lignes sans graduation. Les axes communs des grands graphiques sont conservés.
- Branche dédiée : `fix/task-047-observatory-mobile-axes`.
- Changements : mini-courbes KPI avec échelle verticale graduée, axe temporel Début/Fin, libellés accessibles ; CSS des axes ; icône de retour au site non rétrécissable, prioritaire à l'extrémité droite de l'en-tête mobile, avec paliers 520/360 px.
- Test ciblé ajouté : `test/owner-observatory-mobile.test.js` (structure des axes, styles, règles responsive).
- Vérification de cascade : `owner-responsive.css` est chargé en dernier ; le correctif maison est donc placé dans cette feuille, pas dans `owner.css`.
- Tests locaux : non exécutés (pas d'environnement de dépôt local dans cette session). Empreinte Service Worker : les fichiers Owner concernés ne figurent pas dans la liste SHELL du SW ; aucun changement de `public/sw.js` prévu.
- Diff contrôlé contre le dernier main : 8 fichiers, 14 commits de suivi/code, aucun retard de branche ; PR #254 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/254.
- CI initiale push #48921972846 et PR #48921999463 : les deux échouaient sur le même test ajouté par TASK-047, pas sur les tests métier. Le test cherchait `.topright .site-back` comme bloc CSS autonome alors que la règle valide est un sélecteur groupé avec `.search` et `.iconbtn`. Correction du test uniquement : il vérifie désormais le groupe réel dans le palier 360 px. Commit correctif : `a221d8c9295994fe4c0d230677548cbf42b80db4`. Nouvelle CI à contrôler ; aucun résultat final revendiqué.
- Prochaine action : attendre la conclusion des jobs CI, corriger toute erreur et mettre à jour ce relais. Aucun merge, déploiement, accès production ou modification Neon/Render.
