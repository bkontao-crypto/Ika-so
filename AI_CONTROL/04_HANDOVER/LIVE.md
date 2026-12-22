# Relais IKA SÔ — 22/12/2026 — réconciliation après livraisons publicitaires

## Mise à jour — 22/12/2026 — publicités latérales sur toutes les pages, saut de mise en page
- Demande du propriétaire. Branche `fix/pub-laterale-pages-et-saut-2026-12-22`, PR vers `Nouvelle/Conception_de_sponsoring` ; non fusionnée, non déployée.
- Découvrir, Annonceurs, Partenaires, Carte : publicités latérales (« accueil » et « annonces ») en plus des campagnes sponsorisées. Colonne réservée dès le premier affichage (le contenu ne rétrécit plus). Nouveau composant `public/js/components/sidebar-ads.js`. Aucun serveur, base ni migration.
- Tests locaux (PostgreSQL 16 jetable) : 1315/1316 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, publicités retardées : largeur du contenu constante sur les six pages. Recette du propriétaire à faire.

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
