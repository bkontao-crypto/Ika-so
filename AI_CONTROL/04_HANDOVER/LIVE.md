# Relais — 10/12/2026 — après fusion TASK-044

- TASK-044 : corrections code fusionnées dans `main` par PR #228 à 15:13:21 UTC.
- Commit de fusion : `b6282301107b4c21e94d330ee6dc944ff4465aa6`.
- CI post-fusion push #48577540174 : succès ; `npm ci`, `npm run stamp-sw:check`, `npm test` réussis ; 1 095 tests, 0 échec, 0 ignoré.
- Code livré : dialogue mobile ARIA, focus initial, confinement Tab/Shift+Tab, Échap, retour focus, inert/aria-hidden et scroll restaurés ; safe-area, cibles tactiles 44 px, ajustements en-tête étroit, empreinte Service Worker.
- Recette post-fusion : TinyFish run `5dde787a-5b03-4d7b-8e94-7ec7f7456eef`. Largeur navigateur ~982 px (et contrôle desktop à 1280 px), sans débordement horizontal ni chevauchement détecté. Viewports 360×800, 390×844 et 768×1024 non applicables avec l'outil.
- Vue desktop : liens de navigation horizontaux ; pas de hamburger ni bottom-nav visibles à cette largeur. Ne pas interpréter cela comme un test mobile.
- Clavier : Tab et un indicateur de focus ont été observés ; Shift+Tab et retour focus non testés. Échap n'a pas d'effet visible sans dialogue mobile ouvert.
- Aucune connexion, soumission, donnée ou action métier. Aucun changement Render/Neon et aucun déploiement vérifié/revendiqué.
- Statut : implémentation et CI vérifiées ; certification multi-viewport/accessibilité réelle reste ouverte.
- Action suivante : recette manuelle sur un téléphone ou navigateur permettant d'émuler les trois viewports et tester le menu au clavier ; consigner les résultats avant de marquer TASK-044 terminée.