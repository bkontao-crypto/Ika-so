# ÉTAT DE REPRISE — Owner Center : petit écran (tableaux, débordements, maison, doublons, en-têtes) — fiche dédiée

- Dernière mise à jour : 2026-12-11
- Branche : `fix/doublon-plus-et-espacement-entetes` (depuis `main` `f5bcf1c`), PR à ouvrir en brouillon
- Statut général : prêt à valider (recette navigateur Android à faire)

## 1. Dernière tâche
(a) Double « + » sur le bouton Publier de l'en-tête du site : `chrome.js` ajoute déjà une icône « + » ; un texte du bouton commençant par « + » (réglable dans Owner Center > Personnalisation > En-tête) donnait deux « + ». Cause déduite du code : non reproduite à l'écran.
(b) En-têtes trop collées au contenu et éléments collants qui passaient sous la barre du haut (`.dayhead` à 68 px pour une barre de 72 px).
Déjà dans `main` : tableaux en cartes, anti-débordement, barre du haut, graphiques, nouvelle maison.

## 2. Fichiers modifiés
- `public/js/components/chrome.js` — `publishText()` retire les « + » ou espaces en tête du texte du bouton Publier ; l'icône reste.
- `public/css/owner-hero.css` — variable `--topbar-h` (72 / 64 px) pour `.dayhead`, `.sidecol`, `.cz-sticky`, `scroll-padding-top` ; marges sous `.welcome`, `.panelhead` et titres de carte.

## 3. Vérifications
- Non exécuté : `npm test`, navigateur, Android réel. `design-smoke` (`scripts/verification/design-smoke/run.py`) compte `.header-publish` : à relancer.
- `stamp-sw` : `chrome.js` est peut-être dans la liste `SHELL` de `public/sw.js` : lancer `npm run stamp-sw:check` et, si besoin, `stamp-sw` avant fusion.

## 4. Points ouverts / blocages
- Autre cause possible du double « + » non trouvée dans le code (aucun `::before` « + » repéré) : demander la page et une capture si le problème persiste.
- Le champ « Texte du bouton principal » de `v-header.js` accepte encore un « + » : il est retiré à l'affichage, pas à l'enregistrement.
- Les « en-têtes trop près du texte » : aucun écran précis identifié ; correctif général. Capture demandée.
- Points ouverts des fiches précédentes toujours valables (infobulle des graphiques, `.cz-colhead` sous 360 px, listes en `div`, styles en ligne de `v-header.js`, `v-expirations.js`, `v-proof-history.js`).
- Pas de lecture de `AI_CONTROL/` ni de `CURRENT_TASK.md` : vérifier l'absence de verrou avant fusion.

## 5. Prochaine tâche exacte
Recette à 360 / 412 / 768 / 1280 px : bouton Publier de l'en-tête du site (un seul « + »), et espacement des en-têtes de l'Owner Center. Joindre une capture de chaque écran encore fautif.

## 6. Fichiers à consulter
1. `public/js/components/chrome.js` ; 2. `public/css/owner-hero.css` ; 3. `public/js/owner/v-header.js` (champ du texte du bouton) ; 4. `public/sw.js` (liste `SHELL`).

## 7. Instructions au prochain agent
Ne pas fusionner dans `main` sans accord du propriétaire. Ne pas toucher à la production. Ne pas annoncer « corrigé » sans capture ou test navigateur.
