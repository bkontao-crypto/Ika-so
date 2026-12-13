# Relais IKA SÔ — 13/12/2026 — TASK-050 interfaces

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de référence : `Nouvelle/Conception_de_sponsoring` (tête vérifiée `de849125f45c70f1ef12c3566a8726740ace30aa`).
- Branche active : `task/task-050-publicite-ui-2026-12-13`, créée depuis la tête de test.
- PR #265 (SQL) et PR #267 (API) sont intégrées dans la branche de test ; PR #267 merge commit `de849125f45c70f1ef12c3566a8726740ace30aa`.
- PR #266 reste ouverte de la branche de test vers `main` ; elle reste hors intervention.
- `main` reste au SHA `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.

## Autorisation active
Le propriétaire a autorisé au niveau A le sous-lot interfaces annonceur et Super Admin, sans nouvelle migration SQL (« Oui vous etes autorsé »). Périmètre : UI, navigation, raccordement aux API existantes, tests et suivi. Aucune fusion, production, opération Neon/Render, déploiement, paiement réel, tarif ou activation commerciale.

## Socle déjà intégré
- Migration additive 135, rollback protégé et test PostgreSQL isolé.
- Services/routes de soumission, historique, révision, recours, file de modération et escalade à 48 heures.
- Blocage serveur de la commande avant approbation et de l'activation avant paiement confirmé.
- Tests du sous-lot API : 1177/1177 réussis sur SHA `42aff29e1b3570639075bf5e358a385310e70dbd` ; commits ultérieurs de suivi uniquement sur la tête de PR API.

## Étape en cours
Construire la page annonceur et la file de modération dans Owner Control Center, sans nouvelle route API ni migration. Vérifier les permissions d'écran côté serveur et côté client, puis lancer CI.

## Limites à préserver
Pas de tarif/budget, pas de prestataire ni paiement, pas de mise en ligne commerciale. Vidéo/carrousel, téléphone/WhatsApp et ciblage d'audience restent non activables avant intégration du moteur de diffusion. Q41 reste indécidée. Ne pas fusionner PR #266 ni toucher à `main`.
