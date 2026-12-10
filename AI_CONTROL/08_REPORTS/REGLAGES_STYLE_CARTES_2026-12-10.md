# Style des cartes « Autres réglages du compte » — 10/12/2026

- Branche : `feat/reglages-style-cartes-2026-12-10` (depuis `main` b628230). Aucune fusion.
- Demande du propriétaire : reprendre le style de la maquette mobile (cartes arrondies, titres, boutons, pastilles). Précision : l'en-tête, les onglets du haut et la barre du bas ne sont PAS concernés.
- Changement : CSS seul, limité au conteneur `.mp-more` (`public/css/mon-profil.css`) ; aucun JS, route, SQL ou donnée. Variables du thème (clair/sombre) réutilisées.
- `public/sw.js` : seule l'empreinte VERSION régénérée (`stamp-sw`).
- Vérifications : `stamp-sw:check` à jour ; `npm test` 1095 tests, 0 échec, 61 ignorés (tests PostgreSQL, pas de base dans ce bac à sable). Capture d'une maquette statique à 390 px, clair et sombre : pas de débordement horizontal. Recette sur la vraie page connectée : NON faite.
- Notes liées à la maquette (non reproduites, hors périmètre) : onglets/navigation de la maquette, boutons « Ouvrir le centre » en vert forêt.
