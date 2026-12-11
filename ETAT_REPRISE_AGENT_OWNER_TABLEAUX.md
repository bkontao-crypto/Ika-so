# ÉTAT DE REPRISE — Owner Center : petit écran (tableaux, débordements, maison des bandeaux) — fiche dédiée

- Dernière mise à jour : 2026-12-11
- Branche : `fix/owner-maison-entetes` (depuis `main` `3dcfdc3`), PR à ouvrir en brouillon
- Statut général : prêt à valider (recette navigateur Android à faire)

## 1. Dernière tâche
Remplacement de la petite maison des bandeaux de page (`.welcome`) : ancien carré à bordure avec l'icône « maison » (la même que le bouton « Retour au site » et l'onglet Accueil) → vraie petite maison dessinée en SVG, sans cadre, sans doublon d'icône. Placement réglé par paliers d'écran.
Précédents déjà dans `main` : tableaux en cartes sous 720 px ; anti-débordement des grilles, barre du haut, graphiques, indicateurs.

## 2. Fichiers modifiés
- `public/js/owner/modern-shell.js` — `heroArt()` construit un SVG (toit, cheminée, porte, deux fenêtres) ; un seul décor par bandeau.
- `public/css/owner-hero.css` — NOUVEAU : taille / marge / place réservée au texte par 3 variables (`--hero`, `--hero-r`, `--hero-gap`) : ≥1400 px 72 px, jusqu'à 1100 px 56 px, jusqu'à 900 px 46 px dans le coin haut, jusqu'à 480 px 38 px, jusqu'à 360 px 32 px ; thème sombre ; masqué à l'impression.
- `public/owner.html` — ajout du lien `owner-hero.css`.

## 3. Vérifications
- Non exécuté : `npm test`, navigateur, Android réel.
- `stamp-sw` : fichiers hors de la liste `SHELL` de `public/sw.js` ; `stamp-sw:check` à lancer par précaution.

## 4. Points ouverts / blocages
- La place réservée à droite du bandeau s'applique à tout le bandeau (texte et boutons) : sur 360 px elle prend environ 54 px.
- Le titre de page apparaît deux fois sur téléphone : fil d'Ariane (barre du haut) et titre du bandeau. Non supprimé (le titre de la barre sert de repère au défilement).
- Doublons de CSS sans effet visible : bloc `:root[data-theme="dark"]` répété dans `owner.css`, `.avatar` défini deux fois. Non touchés.
- Points ouverts de la fiche précédente (infobulle des graphiques décalée, `.cz-colhead` sous 360 px, listes en `div`, styles en ligne de `v-header.js`, `v-expirations.js`, `v-proof-history.js`) toujours valables.
- Pas de lecture de `AI_CONTROL/` ni de `CURRENT_TASK.md` : vérifier l'absence de verrou avant fusion.

## 5. Prochaine tâche exacte
Recette à 320, 360, 412, 768 et 1280 px, clair et sombre : la maison ne doit recouvrir ni titre, ni bouton, ni menu. Joindre une capture de chaque écran encore fautif.

## 6. Fichiers à consulter
1. `public/css/owner-hero.css` ; 2. `public/js/owner/modern-shell.js` ; 3. `public/css/owner-modern.css` (`.welcome`) ; 4. `public/css/owner-tables.css`.

## 7. Instructions au prochain agent
Ne pas fusionner dans `main` sans accord du propriétaire. Ne pas toucher à la production. Ne pas annoncer « corrigé » sans capture ou test navigateur.
