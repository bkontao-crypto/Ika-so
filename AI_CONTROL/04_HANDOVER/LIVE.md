# Relais — 12/12/2026 — TASK-047 en cours

- Base vérifiée : dernier `main` au commit `fab02ab1788dfd00d1ffe805ad2237c19ecdecf8` ; PR #252 (axes des graphiques principaux) et PR #253 (en-tête) sont déjà fusionnées.
- PR #252 ne couvre pas les mini-courbes KPI de l'Observatoire : `v-observatory.js` dessinait encore des lignes sans graduation. Les axes communs des grands graphiques sont conservés.
- Branche dédiée : `fix/task-047-observatory-mobile-axes`.
- Changements : mini-courbes KPI avec échelle verticale graduée, axe temporel Début/Fin, libellés accessibles ; CSS des axes ; icône de retour au site non rétrécissable, prioritaire à l'extrémité droite de l'en-tête mobile, avec paliers 520/360 px.
- Test ciblé ajouté : `test/owner-observatory-mobile.test.js` (structure des axes, styles, règles responsive).
- Vérification de cascade : `owner-responsive.css` est chargé en dernier ; le correctif maison est donc placé dans cette feuille, pas dans `owner.css`.
- Tests locaux : non exécutés (pas d'environnement de dépôt local dans cette session). Empreinte Service Worker : les fichiers Owner concernés ne figurent pas dans la liste SHELL du SW ; aucun changement de `public/sw.js` prévu.
- Prochaine action : relire le diff de branche, ouvrir la PR en brouillon et contrôler les jobs CI. Aucun merge, déploiement, accès production ou modification Neon/Render.
