# Relais — 12/12/2026 — TASK-048 en cours

- Le propriétaire a précisé que l'icône recherchée est la petite maison verte décorative dans chaque bandeau coloré, injectée comme `.hero-art` par `public/js/owner/modern-shell.js`. Ce n'est pas le bouton global `.site-back` de la barre de navigation.
- PR #254 / TASK-047 est déjà fusionnée dans `main` ; elle avait corrigé le bouton global par erreur et les axes KPI, mais pas le positionnement de la petite maison.
- Nouvelle branche dédiée créée depuis `main` : `fix/hero-house-top-right-mobile`.
- Correction frontend ciblée ajoutée à la fin de `public/css/owner-responsive.css` (dernière feuille CSS chargée) : `.welcome > .hero-art` est explicitement positionné en haut à droite jusqu'à 900 px ; palier 360 px avec marges compactes. Le conteneur `.welcome` est explicitement relatif. Aucun changement à `.site-back`.
- Test ciblé ajouté dans `test/owner-observatory-mobile.test.js` : contrôle les règles responsive et confirme que `modern-shell.js` injecte `.hero-art` dans les bandeaux.
- Commits : CSS `aaa48dfdefa91d2553338e1d3ea7e383a851d2c3` ; test `c05bda5bb06c2d222790bdef6e0329195404a3ce`.
- Tests locaux non exécutés ; prochaine étape : contrôler le diff et ouvrir une PR brouillon, puis suivre les contrôles CI. Aucun merge ni déploiement.
