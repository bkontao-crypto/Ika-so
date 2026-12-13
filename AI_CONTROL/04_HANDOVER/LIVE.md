# Relais IKA SÔ — 13/12/2026 — TASK-050 interfaces

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de référence : `Nouvelle/Conception_de_sponsoring` (base UI `de849125f45c70f1ef12c3566a8726740ace30aa`).
- Branche UI : `task/task-050-publicite-ui-2026-12-13`.
- PR #268 : ouverte en brouillon, cible `Nouvelle/Conception_de_sponsoring` ; non fusionnée.
- PR #265 (SQL) et PR #267 (API) intégrées dans la branche de test ; PR #267 merge commit `de849125f45c70f1ef12c3566a8726740ace30aa`.
- PR #266 reste ouverte vers `main`, hors intervention.
- `main` reste au SHA `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.

## Autorisation active
Le propriétaire a autorisé au niveau A le sous-lot interfaces annonceur et Super Admin, sans nouvelle migration SQL (« Oui vous etes autorsé »). Aucune fusion, production, opération Neon/Render, déploiement, paiement réel, tarif ou activation commerciale.

## Livrable UI
- Page annonceur `#/mes-campagnes-publicitaires` : soumission, liste, historique, corrections/révisions et recours.
- File de modération `campaigns` dans Owner Control Center : filtres, prise en revue, décision motivée, traitement séparé des recours.
- Navigation, permission `moderation`, liste blanche analytique et sitemap raccordés.
- Références de visuels hébergés et annonces publiées prises en charge ; téléversement direct de fichiers non intégré.
- Aucun nouvel endpoint ni migration SQL ; aucun budget, tarif, paiement, activation ou diffusion commerciale.

## CI
- Code testé : SHA `e54dd9117df529f1b601c14aa1f1d7a84ba16927`.
- Run #49133948843 : 1179/1179 tests, 0 échec ; jobs `test`, `docker` et `service-worker` réussis.
- La recette visuelle desktop/mobile reste à effectuer ; PR #268 demeure en brouillon.

## Socle et limites à préserver
- Migration additive 135, rollback protégé et tests PostgreSQL isolés déjà intégrés.
- API de soumission, historique, révision, recours, file de modération et escalade 48 h déjà intégrée.
- Vidéo/carrousel, téléphone/WhatsApp et ciblage d'audience restent non activables avant intégration des moteurs de diffusion. Q41 reste indécidée.
- Ne pas fusionner PR #266 ni toucher à `main`.
