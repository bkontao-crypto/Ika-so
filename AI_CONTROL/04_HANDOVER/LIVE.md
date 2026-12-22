# Relais IKA SÔ — 21/12/2026 — TASK-050 ciblage publicitaire

feat/task-050-audience-targeting-engine-2026-12-21
## Mise à jour — 22/12/2026 — bouton « Voir l'annonce » sans effet sur la fiche
- PR #346 (colonne de droite) fusionnée par le propriétaire. Branche `fix/bouton-pub-fiche-2026-12-22`, PR vers `Nouvelle/Conception_de_sponsoring`, non fusionnée.
- Cause : la fiche affichait une publicité renvoyant vers elle-même. Elle n'y est plus affichée.
- Tests locaux : 1316/1317 (échec `restore-check-postgres-roundtrip`, déjà présent) ; clic vérifié dans Chromium.

## Mise à jour — 22/12/2026 — publicités en colonne de droite
- Demande du propriétaire (référence : colonne « Sponsorisé » de Facebook). Branche `fix/pub-laterale-2026-12-22`, PR vers `Nouvelle/Conception_de_sponsoring` ; non fusionnée, non déployée.
- Accueil, Acheter/Louer/Terrains, Carte, Découvrir, Annonceurs, Partenaires : publicités en petites cartes dans une colonne à droite (≥ 1100 px), au-dessus du contenu en dessous. À l'accueil la colonne commence sous la bannière. Aucun changement serveur ni base.
- Tests locaux (PostgreSQL 16, base jetable) : 1315/1316 ; l'échec `restore-check-postgres-roundtrip` se produit aussi sans ce changement. Captures vérifiées à 1366 et 390 px.
- À savoir (TASK-050, PR #344) : une campagne sponsorisée est montrée au plus 3 fois par visiteur et par 24 h.

## Tâche active
Développement du moteur de ciblage publicitaire autorisé le 21/12/2026. Branche de travail : `feat/task-050-audience-targeting-engine-2026-12-21`, issue de `Nouvelle/Conception_de_sponsoring`.
## Mise à jour — 22/12/2026 — limite des deux Superadmin
- Branche `securite/limite-deux-superadmin` (depuis `13cc81f2`). Migration additive 138 : la base refuse un Superadmin sans emplacement ; retour arrière dans `scripts/rollback/`.
- Tests : 1314/1316 (les 2 échecs viennent du bac à sable, hooks Git ignorés). Des jeux d'essai ont été adaptés à la règle.
- Non fait : push, PR, CI, fusion, déploiement.

## Mise à jour — 21/12/2026 — intégration de `main` dans la branche de sponsoring
- Branche locale `integration/main-vers-sponsoring-2026-12-21` : `main` (`cc876c40`) fusionné dans `Nouvelle/Conception_de_sponsoring` (`ecdee95a`). Accord du propriétaire : préparer et tester, sans fusion. Niveau C (la migration 136 arrive avec `main`).
- Conflits résolus : `listing.js` (les deux changements), `server/services/index.js` (union des services), `test/i18n.test.js` (version sponsoring), `SUIVI_EXECUTION.md` (les deux), `sw.js` (empreinte recalculée).
- Tests locaux (PostgreSQL 16) : 1313/1315. Les 2 échecs (`pre-commit-hook.test.js`) viennent du bac à sable, qui ignore les hooks Git.
- Non fait : push, PR, CI GitHub, recette navigateur, déploiement.
Nouvelle/Conception_de_sponsoring

## Règles validées
- Territoire : pays, ville, commune et quartier.
- Catégorie : catégorie ciblée et catégorie consultée.
- Audience : contexte de navigation et catégories consultées uniquement ; aucune donnée sensible ni profilage personnel.
- Fréquence : trois impressions maximum par campagne et par visiteur sur 24 heures.
- Équité : un quota de campagnes par annonceur selon le nombre d'annonceurs éligibles : priorité à une diffusion par annonceur avant toute répétition ; rotation selon impressions cumulées et dernière diffusion, sans priorité budgétaire.

## État de l'étape
- Code serveur modifié pour la sélection contextuelle, la fréquence et l'équité.
- Formulaire annonceur étendu aux champs territoriaux et critères d'audience.
- Migration additive 138 et rollback transactionnel préparés.
- Tests de contrat ajustés ; exécution locale et CI non encore confirmées.
- Contrôle du Service Worker à effectuer avant PR.

## Garde-fous
Niveau C : fusion réservée au propriétaire. Aucune migration réelle, aucune opération Render/Neon/production, aucun déploiement et aucune modification de `main`. La PR #266 vers `main` reste hors périmètre.
