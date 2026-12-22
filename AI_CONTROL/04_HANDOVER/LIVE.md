## État consolidé après fusion de PR #349 — 22/12/2026

- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `a8f3929c414f9895fb522a1022123de821b108e7` (merge commit de PR #349).
- PR #349 fusionnée ; CI push #6305 réussie. Les détails et limites de recette restent conservés dans l'historique ci-dessous.
- PR #348 fusionnée ; runs push #6278 et #6280 réussis.
- PR #346 fusionnée ; CI #6260 réussie.
- TASK-051 (#271), TASK-052 (#328), TASK-053 (#332), TASK-016 (#342), TASK-050 (#344) intégrées ; CI #5406, #6001, #6072, #6193 et #6256 réussies.
- PR #350 est devenue non fusionnable après les modifications simultanées de trois documents de suivi par PR #349. Cette version préserve les ajouts de PR #349 et réapplique la réconciliation.
- PR #266 reste ouverte vers `main` ; ne pas fusionner sans autorisation explicite.
- CI/Chromium ne valent pas recette authentifiée complète ni validation visuelle du propriétaire.
- Aucune migration, donnée, configuration, opération Render/Neon/production ou déploiement n'est effectué ici.

## État consolidé après fusion de PR #349 — 22/12/2026

- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD `a8f3929c414f9895fb522a1022123de821b108e7` (merge commit de PR #349).
- PR #349 — publicités latérales sur toutes les pages et suppression du saut de mise en page : fusionnée ; CI push #6305 réussie. Les détails et limites de recette ci-dessous restent conservés dans l'historique.
- PR #348 — correction du bouton « Voir l'annonce » : fusionnée ; runs push #6278 et #6280 réussis.
- PR #346 — publicités en colonne de droite : fusionnée ; CI #6260 réussie.
- TASK-051 (#271), TASK-052 (#328), TASK-053 (#332), TASK-016 (#342), TASK-050 (#344) : intégrées ; CI #5406, #6001, #6072, #6193 et #6256 réussies.
- PR #350 : PR documentaire initiale, non fusionnable après la fusion de PR #349, qui a modifié simultanément `LIVE.md`, `ETAT_REPRISE_AGENT.md` et `SUIVI_EXECUTION.md`. La présente réconciliation reprend ces fichiers depuis la version la plus récente de la branche d'intégration afin de préserver les informations ajoutées par PR #349.
- PR #266 reste ouverte vers `main` ; ne pas fusionner sans autorisation explicite.
- Les validations CI/Chromium ne valent pas recette authentifiée complète ni validation visuelle du propriétaire.
- Aucune migration, donnée, configuration, opération Render/Neon/production ou déploiement n'est effectué par la réconciliation documentaire.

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
