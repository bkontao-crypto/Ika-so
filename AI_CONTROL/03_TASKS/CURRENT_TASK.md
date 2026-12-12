# Tâche courante — TASK-048 : petite maison verte dans les bandeaux des interfaces

- Date : 12/12/2026.
- Base : branche créée depuis le dernier `main` ; PR #254 déjà fusionnée dans `main` (commit `ed543101052176b2537a8367172897012882cc97`).
- Autorisation : niveau A, demande initiale du propriétaire confirmée : corriger la petite maison verte décorative dans les bandeaux de chaque interface, et non le bouton Maison global de la barre supérieure. Aucun merge ni déploiement par l'agent.
- Branche active : `fix/hero-house-top-right-mobile`.
- Périmètre : ancrer `.welcome > .hero-art` en haut à droite des bandeaux sur les écrans jusqu'à 900 px, avec un palier compact à 360 px. Ne pas toucher à `.site-back`.
- Fichiers applicatifs : `public/css/owner-responsive.css`. Test : `test/owner-observatory-mobile.test.js`, complété pour vérifier l'ancrage et l'injection de la maison par `modern-shell.js`.
- Modifications poussées : CSS commit `aaa48dfdefa91d2553338e1d3ea7e383a851d2c3` ; test commit `c05bda5bb06c2d222790bdef6e0329195404a3ce`.
- Tests locaux non exécutés dans cette session ; CI à lancer après ouverture de PR. Aucun changement API, permission, donnée, migration, SW, Render, Neon ou production.
- PR #255 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/255. CI push #48924614551 en cours ; aucun résultat final encore disponible. Pas de fusion/déploiement.
