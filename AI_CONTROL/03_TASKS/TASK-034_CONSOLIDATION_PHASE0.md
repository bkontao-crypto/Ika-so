# TASK-034 — Consolidation IKA SÔ, Phase 0 : audit et architecture cible

- Date : 06/12/2026.
- Propriétaire : décisions confirmées — ambition complète, méthode progressive, interfaces unifiées par domaine.
- Niveau : A (documentation et audit statique uniquement).
- Base : `main`, commit `431e86f18b3dc03710fd53dd66c77eb29dd4361d`.
- Branche de documentation : `audit/task-034-consolidation-phase0-2026-12-06`.
- PR : #201, fusionnée le 08/12/2026 à 02:51:53 UTC par le propriétaire.
- Statut : AUDIT VALIDÉ PAR LE PROPRIÉTAIRE le 09/12/2026 ; la préparation documentaire de TASK-035 est autorisée séparément.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-06_AUDIT_CONSOLIDATION_IKA_SO.md`.

## Périmètre exécuté
- Lecture de l'Ordonnance consolidée v1.0 et des règles de protection, d'autonomie et de suivi du dépôt.
- Vérification de l'état GitHub, des PR et de la CI après intégration de TASK-033.
- Relecture des chemins d'écriture, écrans, routes, services et tables liés aux constats A à E.
- Requalification des 27 constats : confirmés, partiellement résolus, alias intentionnels, faux positifs et points à cartographier.
- Proposition d'une architecture cible et d'un phasage de consolidation progressive.

## Découvertes importantes
- TASK-033 / PR #200 est déjà fusionnée dans `main` ; le Centre des activations est la base actuelle.
- Les capacités non centrales sont en lecture seule dans l'interface du Centre et renvoient vers leur écran métier.
- Les renvois Paiement en ligne et Badge Étoile restent incorrects.
- Les doublons les plus concrets encore présents concernent le logo, le consentement analytique, les files de demandes et les signalements.
- Certaines ressemblances sont intentionnelles ou correspondent à des domaines différents (alertes programmées vs alertes de confiance, MFA administrative vs personnelle, nom de marque vs titre SEO).
- Les catalogues `ika_offers` et `ika_commercial_products` sont reliés par compatibilité héritée ; aucune suppression n'est justifiée sans cartographie.

## Exclusions
- Aucun code applicatif modifié.
- Aucune migration créée ou exécutée.
- Aucune base de données, donnée réelle, sauvegarde ou restauration modifiée.
- Aucun secret, fournisseur, paiement réel, Render, Neon ou production utilisé.
- Aucune fusion ni aucun déploiement.

## Preuves
- Main HEAD : `431e86f18b3dc03710fd53dd66c77eb29dd4361d`.
- PR #200 intégrée le 06/12/2026 à 19:25 UTC.
- CI GitHub Actions run #4373 / ID `47691312837` : `npm ci`, `npm run stamp-sw:check` et `npm test` réussis.
- Aucune recette navigateur ou production revendiquée.

## Validation du propriétaire et suite
Le propriétaire a explicitement validé le rapport TASK-034 le 09/12/2026. La PR #201 est déjà fusionnée dans main. TASK-035 a été ouverte pour détailler l'architecture des interfaces unifiées et les contrats de services. Cette validation ne vaut pas autorisation de modifier le code applicatif, les API, SQL, les migrations ou la production. Le développement des lots suivants exige une autorisation distincte, conformément aux garde-fous de l'Ordonnance consolidée et d'AI_CONTROL.
