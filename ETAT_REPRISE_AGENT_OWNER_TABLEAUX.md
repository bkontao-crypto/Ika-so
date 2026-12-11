# ÉTAT DE REPRISE — Owner Center : tableaux et débordements sur petit écran (fiche dédiée)

- Dernière mise à jour : 2026-12-11
- Branche : `fix/owner-mobile-debordements` (depuis `main` `a351660`), PR à ouvrir en brouillon
- Statut général : prêt à valider (recette navigateur Android à faire)

## 1. Dernière tâche
Audit des interfaces de l'Owner Center sur petit écran, par lecture du code (CSS `owner.css`, `owner-modern.css`, `owner-customize.css`, `owner-footer.css`, `owner-observatory.css`, `components.css`, `ui.js`, `main.js`, `modern-shell.js`). Aucun rendu navigateur vu.
Précédent : tableaux en cartes sous 720 px (`owner-tables.css` + `responsive-tables.js`), déjà dans `main`.

## 2. Fichiers modifiés
- `public/css/owner-tables.css` — ajouts : (a) `min-width:0` sur les enfants de grille et `grid-auto-columns` sur `.stack`, `overflow-x:clip` sur `.content` (un bloc large n'élargit plus la page) ; (b) barre du haut sous 520 px : fil d'Ariane réduit au titre, boutons 38 px ; bouton « Retour au site » carré sous 720 px (le `padding` d'`owner-modern.css` écrasait celui d'`owner.css`) ; (c) graphiques : axes à 13 px et défilement horizontal sous 720 px ; (d) mini-courbe des indicateurs réduite puis masquée sous 480 px ; (e) lignes `.barrow` sur deux rangées sous 480 px.

## 3. Vérifications
- Non exécuté : `npm test`, navigateur, Android réel.
- `stamp-sw` : `owner-tables.css` n'est pas dans la liste `SHELL` de `public/sw.js` ; `stamp-sw:check` à lancer par précaution.

## 4. Points ouverts / blocages
- Infobulle des graphiques : position calculée par rapport au SVG ; peut être décalée si le graphique a défilé horizontalement.
- `.cz-colhead` (Personnalisation du pied de page) : 4 colonnes en grille, non vérifiée sous 360 px.
- Listes en `div` (kanban, `.tl`, cartes `.request-card`) non revues une à une ; `v-modules.js` (148 Ko) non lu en entier.
- Lignes à `style` en ligne dans `v-header.js`, `v-expirations.js`, `v-proof-history.js` : fonctionnent mais ne sont pas responsives par CSS.
- Pas de lecture de `AI_CONTROL/` ni de `CURRENT_TASK.md` : vérifier l'absence de verrou avant fusion.

## 5. Prochaine tâche exacte
Recette à 360, 412 et 768 px, clair et sombre : barre du haut, Vue générale, Statistiques / Graphiques, Utilisateurs, Annonces & modération, Paiements, Journal financier, Retraits, Portefeuilles, Personnalisation du site (pied de page, en-tête). Noter chaque écran déformé avec capture, puis corriger ciblé.

## 6. Fichiers à consulter
1. `public/css/owner-tables.css` ; 2. `public/css/owner.css` ; 3. `public/css/owner-modern.css` ; 4. `public/js/owner/main.js` (barre du haut) ; 5. `public/js/owner/ui.js` (graphiques, `table()`).

## 7. Instructions au prochain agent
Ne pas fusionner dans `main` sans accord du propriétaire. Ne pas toucher à la production. Ne pas annoncer « corrigé » sans capture ou test navigateur.
