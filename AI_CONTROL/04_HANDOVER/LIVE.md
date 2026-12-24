# Relais IKA SÔ — état vivant

ui/owner-center-statistiques-2026-12-23
## Mise à jour — 23/12/2026 — Owner Center : bandeaux d'analyse et « Clients & prospects »
- Demande du propriétaire. Branche `ui/owner-center-statistiques-2026-12-23` (depuis `main` après fusion de la PR #358), PR vers `main`, non fusionnée.
- Bandeau commun sur 48 écrans (7/30/90 j/1 an, comparaison, courbe, répartition) ; nouvel écran Superadmin « Clients & prospects » (prospects notés, parcours, demande/offre, budgets, activité, fidélité). Lecture seule, aucune migration, aucun e-mail ni téléphone renvoyé.
- Routes `GET /staff/owner/insights/:screen` (droits de l'écran) et `GET /staff/owner/audience` (Superadmin) ; matrice des droits : 33 délégables, 15 réservés.
- Tests locaux : 1321/1322 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, 53 écrans : aucune erreur serveur ni de script, aucun débordement de page. Données de démonstration seulement.
- Reste : recette du propriétaire ; performance non mesurée sur gros volume ; déploiement non vérifié.

## Mise à jour — 23/12/2026 — pièces jointes de la messagerie
- Branche `feat/pieces-jointes-messagerie` (depuis `main` `8bfcbcc3`). Migration 143 : une pièce jointe par message (JPEG, PNG, WebP, PDF ; 2 Mo ; 10 par heure), lisible par les deux participants seulement. Pas encore pour les échanges avec l'équipe de la plateforme.
- Tests locaux : voir la PR. Écran non essayé dans un navigateur. Non fait : PR, CI, fusion, déploiement.
main
## Mise à jour — 23/12/2026 — Centre des activations : interface et lien GitHub
- Demande du propriétaire. Branche `ui/centre-activations-coherent-2026-12-23`, PR #358, fusionnée le 23/12/2026.
- Écran refait : compteurs-filtres (leur somme = total), recherche, cartes par famille, onglets, « Tout vérifier ». Lien GitHub retiré (seul lien vers le dépôt trouvé dans `public/` et `server/`) ; test ajouté. Corrigés : texte « null » dans la fiche et l'assistant, lien « Pixels marketing » vers le mauvais onglet. Aucune migration ; règles d'activation inchangées.
- Services externes fonctionnels (Mapbox, paiements, Google, pixels sous consentement, e-mail/SMS) conservés.
- Tests locaux (PostgreSQL 16 jetable) : 1320/1321 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, clair et sombre : aucune erreur, aucune requête externe.
- Reste : recette visuelle du propriétaire ; déploiement non vérifié.

## État réel du dépôt — 22/12/2026

- Branche de référence vérifiée : `main`.
- HEAD observé : `677a9f0917b356e0c54d26c1636e247629cca083` (fusion de la PR #354).
- PR #266 : GitHub la signale fermée et fusionnée vers `main` ; elle a intégré la branche de sponsoring (121 fichiers), dont les migrations 135, 137, 138 et 139.
- PR #353 : GitHub la signale fermée et fusionnée ; son périmètre est documentaire (11 fichiers Markdown). CI #6345 et #6346 réussies.
- PR #354 : publicité dans la fiche d'annonce, fusionnée dans `main` ; CI #6351 réussie sur `test`, `docker` et `service-worker`.
- PR #350 : fermée sans fusion ; remplacée par la réconciliation documentaire ultérieure.
- Dernière migration observée dans le dépôt : 139. L'état d'application sur Neon n'est pas vérifié ; aucune exécution réelle n'est attestée.
- Aucun déploiement Render/production, aucune recette authentifiée complète, aucun paiement réel et aucune certification de production ne sont attestés par ces fusions/CI.
- Les fusions observées sur GitHub sont consignées comme des faits d'état ; cette mise à jour documentaire ne constitue pas une autorisation de nouvelles fusions ou d'opérations de production.

## Historique détaillé
## Historique détaillé
# Relais IKA SÔ — 22/12/2026 — réconciliation après livraisons publicitaires

## Mise à jour — 22/12/2026 — publicités latérales sur toutes les pages, saut de mise en page
- Demande du propriétaire. Branche `fix/pub-laterale-pages-et-saut-2026-12-22`, PR #349 vers `Nouvelle/Conception_de_sponsoring` ; fusion demandée par le propriétaire le 22/12. Déploiement non vérifié.
- Découvrir, Annonceurs, Partenaires, Carte : publicités latérales (« accueil » et « annonces ») en plus des campagnes sponsorisées. Colonne réservée dès le premier affichage (le contenu ne rétrécit plus). Nouveau composant `public/js/components/sidebar-ads.js`. Aucun serveur, base ni migration.
- Tests locaux (PostgreSQL 16 jetable) : 1315/1316 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, publicités retardées : largeur du contenu constante sur les six pages. Recette du propriétaire à faire.

## Mise à jour — 22/12/2026 — bouton « Voir l'annonce » sans effet sur la fiche
- PR #346 (colonne de droite) fusionnée par le propriétaire. Branche `fix/bouton-pub-fiche-2026-12-22`, PR vers `Nouvelle/Conception_de_sponsoring`, non fusionnée.
- Cause : la fiche affichait une publicité renvoyant vers elle-même. Elle n'y est plus affichée.
- Tests locaux : 1316/1317 (échec `restore-check-postgres-roundtrip`, déjà présent) ; clic vérifié dans Chromium.

## Mise à jour — 22/12/2026 — publicités en colonne de droite
- Demande du propriétaire (référence : colonne « Sponsorisé » de Facebook). Branche `fix/pub-laterale-2026-12-22`, PR #346 fusionnée par le propriétaire le 22/12.
- Accueil, Acheter/Louer/Terrains, Carte, Découvrir, Annonceurs, Partenaires : publicités en petites cartes dans une colonne à droite (≥ 1100 px), au-dessus du contenu en dessous. À l'accueil la colonne commence sous la bannière. Aucun changement serveur ni base.
- Tests locaux (PostgreSQL 16, base jetable) : 1315/1316 ; l'échec `restore-check-postgres-roundtrip` se produit aussi sans ce changement. Captures vérifiées à 1366 et 390 px.
- À savoir (TASK-050, PR #344) : une campagne sponsorisée est montrée au plus 3 fois par visiteur et par 24 h.

## État confirmé
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `473c0e584f8b42bf6f723dcfa1a4b757b20972e8`.
- TASK-051 : PR #271 intégrée.
- TASK-052 : PR #328 intégrée.
- TASK-053 : PR #332 intégrée.
- TASK-016 (reprise automatique après rétablissement d'une annonce modérée) : PR #342 intégrée.
- TASK-050 (moteur de ciblage publicitaire) : PR #344 intégrée.
- Publicités en colonne latérale : PR #346 intégrée.
- CI relue sur les HEAD des six PR : runs #5406, #6001, #6072, #6193, #6256 et #6260, tous réussis.
- La recette authentifiée complète et la validation visuelle du propriétaire restent distinctes de la CI. La PR #346 mentionne des captures Chromium à 1366 px et 390 px.
- PR #266 reste ouverte, de `Nouvelle/Conception_de_sponsoring` vers `main` (HEAD de branche `473c0e584f8b42bf6f723dcfa1a4b757b20972e8`). Ne pas fusionner sans autorisation explicite.

## Migrations
- Dernière migration présente : `139_superadmin_limite_deux.sql`.
- Migration 138 : ciblage publicitaire TASK-050.
- Migration 139 : contrainte d'emplacement Superadmin.
- Aucune migration 140 présente ou nécessaire à cette réconciliation.
- Historique des migrations appliquées sur Neon non consulté / non accessible ; aucune migration réelle exécutée.

## Garde-fous et reprise
Aucune modification de `main`, aucune fusion, aucun déploiement, aucune opération Render/Neon/production et aucun paiement réel. Aucune tâche de code active n'est verrouillée. Prochaine étape : choisir et autoriser le prochain lot à partir du backlog à jour, sans recommencer les livraisons déjà intégrées.
