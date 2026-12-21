# Relais IKA SÔ — 21/12/2026 — TASK-050 ciblage publicitaire

## Tâche active
Développement du moteur de ciblage publicitaire autorisé le 21/12/2026. Branche de travail : `feat/task-050-audience-targeting-engine-2026-12-21`, issue de `Nouvelle/Conception_de_sponsoring`.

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
