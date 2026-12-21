# Tâche courante — TASK-050 moteur de ciblage publicitaire

- Date : 21/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `feat/task-050-audience-targeting-engine-2026-12-21`.
- Autorisation : accord explicite du propriétaire du 21/12/2026 ; niveau C en raison de la migration additive 138.
- Objectif : appliquer le ciblage territorial, par catégorie et contexte de navigation, limiter la répétition publicitaire et répartir équitablement la diffusion entre annonceurs.
- Plafond technique initial : trois impressions par campagne et par visiteur sur 24 heures ; un quota de campagnes par annonceur selon le nombre d'annonceurs éligibles : priorité à une diffusion par annonceur avant toute répétition.
- Protection : aucune donnée sensible ni profilage personnel ; identifiant visiteur aléatoire en cookie HTTP-only, seul son hash SHA-256 est conservé.
- Garde-fous : aucune modification de `main`, aucune fusion sans clic du propriétaire, aucun déploiement, aucune migration réelle, aucune opération Render/Neon/production, aucun paiement réel.
- État : code initial, migration 138 et rollback préparés ; revue, tests et CI à effectuer avant livraison.
